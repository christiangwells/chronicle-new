import dayjs from 'dayjs'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { prisma } from '~/db'
import { searchEntries } from '~/features/search/data/search-entries'
import { getTagCountsByYear } from '~/features/tags/data/get-count-by-year'
import { createTestUser } from '~/test/server-fn'

import { EntryContextType } from '../types'

import { createEntry } from './create'
import { getEntriesByContext } from './get-by-context'
import { getEntryByUuid } from './get-by-uuid'
import { getEntriesCountByDate } from './get-count-by-date'
import { getEntriesCountByMonth } from './get-count-by-month'
import { getLatestEntryMonth } from './get-latest-month'
import { getEntriesOnThisDay } from './get-on-this-day'
import { updateEntry } from './update'

vi.mock('@tanstack/react-start', async () => ({
  createServerFn: (await import('~/test/server-fn')).createTestServerFn,
  useServerFn: vi.fn(),
}))
vi.mock('~/lib/auth/middleware', () => ({ authMiddleware: {} }))

// Either side of month and year edges, and a time that daylight saving skips in Sydney
const DATES = [
  '2025-12-31T23:59',
  '2026-01-01T00:00',
  '2026-09-30T23:30',
  '2026-10-01T00:30',
  '2026-10-01T09:00',
  '2026-10-04T02:30',
  '2026-10-31T23:59',
]

function create(date: string) {
  return createEntry({
    data: {
      input: {
        date,
        title: '',
        text: '<p>Hello</p>',
        tags: [{ type: 'new', text: 'work' }],
        promptId: null,
      },
    },
  })
}

describe('entry dates', () => {
  beforeEach(async () => {
    await createTestUser()
  })

  it('keeps the date as written when creating and updating', async () => {
    const entry = await create('2026-10-04T02:30')
    expect(entry.date).toBe('2026-10-04T02:30')

    const input = { title: '', text: entry.text, tags: [], promptId: null }
    const updated = await updateEntry({
      data: { id: entry.id, input: { ...input, date: entry.date } },
    })
    expect(updated.date).toBe('2026-10-04T02:30')

    const stored = await prisma.entry.findUniqueOrThrow({
      where: { id: entry.id },
    })
    expect(stored.date).toBe('2026-10-04T02:30')
  })

  it.each([
    '2026-10-01',
    '2026-10-01T09:00Z',
    '2026-10-01T09:00+10:00',
    '2026-10-01T09:00:00',
    '2026-02-31T09:00',
  ])('rejects %s', async (date) => {
    await expect(create(date)).rejects.toThrow('A valid date is required')
  })

  it('lists as many entries for each month as the sidebar counts', async () => {
    for (const date of DATES) await create(date)

    const counts = await getEntriesCountByMonth()
    expect(counts).toEqual({
      2025: { 12: 1 },
      2026: { '01': 1, '09': 1, 10: 4 },
    })

    for (const [year, months] of Object.entries(counts)) {
      for (const [month, count] of Object.entries(months)) {
        const entries = await getEntriesByContext({
          data: {
            contextType: EntryContextType.month,
            contextId: `${year}-${month}`,
          },
        })
        expect(entries).toHaveLength(count)
      }
    }
  })

  it('lists as many entries for each date as the sidebar counts', async () => {
    for (const date of DATES) await create(date)

    const counts = await getEntriesCountByDate()
    expect(counts).toEqual({
      2025: { 12: { 31: 1 } },
      2026: {
        '01': { '01': 1 },
        '09': { 30: 1 },
        10: { '01': 2, '04': 1, 31: 1 },
      },
    })

    for (const [year, months] of Object.entries(counts)) {
      for (const [month, days] of Object.entries(months)) {
        for (const [day, count] of Object.entries(days)) {
          const entries = await getEntriesByContext({
            data: {
              contextType: EntryContextType.date,
              contextId: `${year}-${month}-${day}`,
            },
          })
          expect(entries).toHaveLength(count)
        }
      }
    }
  })

  it('finds an entry only under the month and date it was written on', async () => {
    const { uuid } = await create('2026-10-01T00:30')
    const find = (
      contextType: EntryContextType.month | EntryContextType.date,
      contextId: string,
    ) =>
      getEntryByUuid({
        data: { uuid, entryContext: { contextType, contextId } },
      })

    await expect(find(EntryContextType.month, '2026-10')).resolves.toBeTruthy()
    await expect(
      find(EntryContextType.date, '2026-10-01'),
    ).resolves.toBeTruthy()
    await expect(find(EntryContextType.month, '2026-09')).rejects.toBeTruthy()
    await expect(find(EntryContextType.date, '2026-09-30')).rejects.toBeTruthy()
  })

  it('gets the latest month and tag counts by year from the written date', async () => {
    await create('2025-12-31T23:59')
    await create('2026-01-01T00:00')

    expect(await getLatestEntryMonth()).toEqual({
      contextType: EntryContextType.month,
      contextId: '2026-01',
    })
    expect(await getTagCountsByYear()).toEqual({
      2025: [{ text: 'work', count: 1 }],
      2026: [{ text: 'work', count: 1 }],
    })
  })

  it('gets entries on this day by the written date', async () => {
    // Every 4 years, so this also works on February 29
    const thisDay = dayjs().subtract(4, 'year').format('YYYY-MM-DD')
    const nextDay = dayjs(thisDay).add(1, 'day').format('YYYY-MM-DD')
    await create(`${thisDay}T00:00`)
    await create(`${thisDay}T23:59`)
    await create(`${nextDay}T00:00`)

    const entries = await getEntriesOnThisDay()
    expect(entries.map(({ date }) => date)).toEqual([
      `${thisDay}T23:59`,
      `${thisDay}T00:00`,
    ])
  })

  it('includes the whole of the first and last day when searching', async () => {
    for (const date of DATES) await create(date)

    const { results } = await searchEntries({
      data: { from: '2026-10-01', to: '2026-10-31', sort: 'oldest' },
    })
    expect(results.map(({ date }) => date)).toEqual([
      '2026-10-01T00:30',
      '2026-10-01T09:00',
      '2026-10-04T02:30',
      '2026-10-31T23:59',
    ])
  })
})
