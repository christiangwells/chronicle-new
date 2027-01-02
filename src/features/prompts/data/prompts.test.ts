import { beforeEach, describe, expect, it, vi } from 'vitest'

import { prisma } from '~/db'
import { createEntry } from '~/features/entries/data/create'
import { getEntryByUuid } from '~/features/entries/data/get-by-uuid'
import { searchEntries } from '~/features/search/data/search-entries'
import { createTestUser } from '~/test/server-fn'

import { createPrompt } from './create'
import { deletePrompt } from './delete'
import { getPrompts } from './get-prompts'
import { setPromptArchived } from './set-archived'
import { updatePrompt } from './update'

vi.mock('@tanstack/react-start', async () => ({
  createServerFn: (await import('~/test/server-fn')).createTestServerFn,
  useServerFn: vi.fn(),
}))
vi.mock('~/lib/auth/middleware', () => ({ authMiddleware: {} }))

const create = (name: string, body = 'What went well?') =>
  createPrompt({ data: { input: { name, body } } })

const write = (promptId: number | null) =>
  createEntry({
    data: {
      input: {
        date: '2026-10-01T09:00',
        title: '',
        text: '<p>Hello</p>',
        tags: [],
        promptId,
      },
    },
  })

beforeEach(async () => {
  await createTestUser()
})

describe('saving prompts', () => {
  it('trims the name and body, and stores a blank name as null', async () => {
    expect(await create(' Review ', ' Hi\nthere ')).toMatchObject({
      name: 'Review',
      body: 'Hi\nthere',
    })
    expect((await create('  ')).name).toBeNull()
  })

  it('requires a body', async () => {
    await expect(create('Review', '  ')).rejects.toThrow('Prompt is required')
  })

  it('rejects a name that only differs by case, even if archived', async () => {
    const { id } = await create('Review')
    await setPromptArchived({ data: { id, archived: true } })
    const other = await create('Other')

    await expect(create('REVIEW')).rejects.toThrow('already has this name')
    await expect(
      updatePrompt({
        data: { id: other.id, input: { name: 'review', body: 'Hi' } },
      }),
    ).rejects.toThrow('already has this name')
  })

  it('allows several unnamed prompts, and changing the case of a name', async () => {
    await create('')
    await create('')
    const { id } = await create('Review')

    const updated = await updatePrompt({
      data: { id, input: { name: 'REVIEW', body: 'Hi' } },
    })
    expect(updated.name).toBe('REVIEW')
  })
})

describe('using prompts', () => {
  it('shows the current wording on entries', async () => {
    const { id } = await create('Review')
    const { uuid } = await write(id)
    await updatePrompt({ data: { id, input: { name: '', body: 'Reworded' } } })

    const entry = await getEntryByUuid({ data: { uuid } })
    expect(entry.prompt).toMatchObject({ id, name: null, body: 'Reworded' })
  })

  it('counts entries, and finds as many when searching', async () => {
    const { id } = await create('B')
    await create('A')
    await write(id)
    await write(id)
    await write(null)

    const prompts = await getPrompts()
    expect(prompts.map(({ name, entryCount }) => [name, entryCount])).toEqual([
      ['A', 0],
      ['B', 2],
    ])

    const { total } = await searchEntries({ data: { prompt: id } })
    expect(total).toBe(2)
  })

  it('does not match the wording of prompts when searching', async () => {
    const { id } = await create('Review', 'What went well?')
    await write(id)

    expect((await searchEntries({ data: { q: 'well' } })).total).toBe(0)
  })
})

describe('removing prompts', () => {
  it('deletes one without entries', async () => {
    const { id } = await create('Review')
    await deletePrompt({ data: { id } })
    expect(await getPrompts()).toEqual([])
  })

  it('only archives one with entries, which keep it', async () => {
    const { id } = await create('Review')
    const { uuid } = await write(id)

    await expect(deletePrompt({ data: { id } })).rejects.toThrow(
      'can only be archived',
    )
    // The database enforces it too
    await expect(prisma.prompt.delete({ where: { id } })).rejects.toThrow()

    await setPromptArchived({ data: { id, archived: true } })
    const entry = await getEntryByUuid({ data: { uuid } })
    expect(entry.prompt?.archivedAt).toBeInstanceOf(Date)

    await setPromptArchived({ data: { id, archived: false } })
    expect((await getPrompts())[0].archivedAt).toBeNull()
  })
})

it("can't see, change or use another user's prompts", async () => {
  const { id } = await create('Review')
  await createTestUser()

  expect(await getPrompts()).toEqual([])
  await expect(write(id)).rejects.toThrow('does not belong to this user')

  const notFound = { code: 'P2025' }
  await expect(
    updatePrompt({ data: { id, input: { name: '', body: 'Changed' } } }),
  ).rejects.toMatchObject(notFound)
  await expect(
    setPromptArchived({ data: { id, archived: true } }),
  ).rejects.toMatchObject(notFound)
  await expect(deletePrompt({ data: { id } })).rejects.toMatchObject(notFound)
})
