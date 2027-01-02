import { beforeEach, describe, expect, it } from 'vitest'

import { prisma } from '~/db'
import type { TagInput } from '~/features/tags/lib'
import { createTestUser } from '~/test/server-fn'

import { saveExistingEntry, saveNewEntry } from './save-entry'

import type { EntryInput } from '.'

function buildInput(input: Partial<EntryInput> = {}): EntryInput {
  return {
    date: '2026-10-01T09:00',
    title: 'Title',
    text: '<p>Hello</p>',
    tags: [],
    promptId: null,
    ...input,
  }
}

const newTag = (text: string): TagInput => ({ type: 'new', text })

const getTagTexts = ({ tags }: { tags: Array<{ text: string }> }) =>
  tags.map(({ text }) => text)

let userId: string

beforeEach(async () => {
  userId = await createTestUser()
})

describe.each([
  ['saveNewEntry', (input: EntryInput) => saveNewEntry(userId, input)],
  [
    'saveExistingEntry',
    async (input: EntryInput) => {
      const { id } = await saveNewEntry(userId, buildInput())
      return saveExistingEntry(userId, id, input)
    },
  ],
])('%s', (_name, save) => {
  it('creates new tags alongside existing ones', async () => {
    const { tags } = await saveNewEntry(
      userId,
      buildInput({ tags: [newTag('home')] }),
    )

    const entry = await save(
      buildInput({
        tags: [
          { type: 'existing', id: tags[0].id, text: 'home' },
          newTag('work'),
        ],
      }),
    )

    expect(getTagTexts(entry)).toEqual(['home', 'work'])
    expect(entry.tags[0].id).toBe(tags[0].id)
  })

  it('reuses a tag that only differs by case, keeping its spelling', async () => {
    await saveNewEntry(userId, buildInput({ tags: [newTag('Work')] }))

    const entry = await save(buildInput({ tags: [newTag('WORK')] }))

    expect(getTagTexts(entry)).toEqual(['Work'])
    expect(await prisma.tag.count({ where: { userId } })).toBe(1)
  })

  it("rejects another user's tag", async () => {
    const otherEntry = await saveNewEntry(
      await createTestUser(),
      buildInput({ tags: [newTag('work')] }),
    )
    const { id, text } = otherEntry.tags[0]

    await expect(
      save(buildInput({ tags: [{ type: 'existing', id, text }] })),
    ).rejects.toThrow('One or more tags do not belong to this user')
  })

  it('sets and clears the prompt, which can be archived', async () => {
    const { id } = await prisma.prompt.create({
      data: { userId, body: 'What went well?', archivedAt: new Date() },
    })

    expect((await save(buildInput({ promptId: id }))).promptId).toBe(id)
    expect((await save(buildInput({ promptId: null }))).promptId).toBeNull()
  })

  it('trims the title, and stores a blank one as null', async () => {
    expect((await save(buildInput({ title: ' Hi ' }))).title).toBe('Hi')
    expect((await save(buildInput({ title: '  ' }))).title).toBeNull()
  })

  it('stores a plain text version of the text', async () => {
    const { id } = await save(
      buildInput({ text: '<p>Fish &amp; <strong>chips</strong></p>' }),
    )

    const { plainText } = await prisma.entry.findUniqueOrThrow({
      where: { id },
      omit: { plainText: false },
    })
    expect(plainText).toBe('Fish & chips')
  })
})

describe('saveExistingEntry', () => {
  it('replaces the tags, without deleting ones that are now unused', async () => {
    const { id } = await saveNewEntry(
      userId,
      buildInput({ tags: [newTag('home')] }),
    )

    const entry = await saveExistingEntry(
      userId,
      id,
      buildInput({ tags: [newTag('work')] }),
    )

    expect(getTagTexts(entry)).toEqual(['work'])
    expect(await prisma.tag.count({ where: { userId } })).toBe(2)
  })

  it("rejects another user's entry, without creating tags", async () => {
    const { id } = await saveNewEntry(userId, buildInput())
    const otherUserId = await createTestUser()

    await expect(
      saveExistingEntry(
        otherUserId,
        id,
        buildInput({ title: 'Changed', tags: [newTag('work')] }),
      ),
    ).rejects.toMatchObject({ code: 'P2025' })

    const entry = await prisma.entry.findUniqueOrThrow({ where: { id } })
    expect(entry.title).toBe('Title')
    expect(await prisma.tag.count({ where: { userId: otherUserId } })).toBe(0)
  })
})
