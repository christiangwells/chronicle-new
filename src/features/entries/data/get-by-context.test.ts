import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  type EntryContext,
  isInEntryContext,
} from '~/features/entries/lib/entry-context'
import { EntryContextType } from '~/features/entries/types'
import { createTestUser } from '~/test/server-fn'

import { createEntry } from './create'
import { getEntriesByContext } from './get-by-context'
import { getEntryByUuid } from './get-by-uuid'

vi.mock('@tanstack/react-start', async () => ({
  createServerFn: (await import('~/test/server-fn')).createTestServerFn,
  useServerFn: vi.fn(),
}))
vi.mock('~/lib/auth/middleware', () => ({ authMiddleware: {} }))

const { month, date, tag } = EntryContextType

function create(entryDate: string, tags: string[] = []) {
  return createEntry({
    data: {
      input: {
        date: entryDate,
        title: '',
        text: '<p>Hello</p>',
        tags: tags.map((text) => ({ type: 'new' as const, text })),
        promptId: null,
      },
    },
  })
}

describe('getEntriesByContext', () => {
  beforeEach(async () => {
    await createTestUser()
  })

  it('lists exactly the entries that are in the context', async () => {
    const entries = [
      await create('2026-09-30T23:59', ['work']),
      await create('2026-10-01T00:00', ['work', 'home']),
      await create('2026-10-01T09:00', ['homework']),
      await create('2026-10-31T23:59'),
      // Looks like a date, but is a tag
      await create('2025-10-01T12:00', ['2026-10-01']),
    ]
    const contexts = [
      { contextType: month, contextId: '2026-10' },
      { contextType: month, contextId: '2026-01' },
      { contextType: date, contextId: '2026-10-01' },
      { contextType: tag, contextId: 'work' },
      { contextType: tag, contextId: 'home' },
      { contextType: tag, contextId: 'Work' },
      { contextType: tag, contextId: '2026-10-01' },
    ] satisfies EntryContext[]

    const counts: number[] = []
    for (const context of contexts) {
      const listed = await getEntriesByContext({ data: context })
      const members = entries.filter((entry) =>
        isInEntryContext(entry, context),
      )

      expect(listed.map(({ id }) => id).sort()).toEqual(
        members.map(({ id }) => id).sort(),
      )
      counts.push(listed.length)
    }

    expect(counts).toEqual([3, 0, 2, 2, 1, 0, 1])
  })

  it("doesn't list another user's entries", async () => {
    await create('2026-10-01T09:00', ['work'])
    await createTestUser()

    const byDate = { contextType: date, contextId: '2026-10-01' } as const
    const byTag = { contextType: tag, contextId: 'work' } as const
    expect(await getEntriesByContext({ data: byDate })).toEqual([])
    expect(await getEntriesByContext({ data: byTag })).toEqual([])
  })

  it('rejects invalid contexts', async () => {
    const entryContext = { contextType: month, contextId: '%' } as const

    await expect(getEntriesByContext({ data: entryContext })).rejects.toThrow()
    await expect(
      getEntryByUuid({ data: { uuid: 'any', entryContext } }),
    ).rejects.toThrow()
  })
})
