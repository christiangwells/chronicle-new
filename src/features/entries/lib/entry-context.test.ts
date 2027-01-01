import { describe, expect, it } from 'vitest'

import { EntryContextType } from '../types'

import {
  entryContextSchema,
  getEntryContext,
  getEntryContextAfterEdit,
  getEntryContextTitle,
} from './entry-context'

const { month, date, tag } = EntryContextType

const work = { id: 1, text: 'work', userId: 'user', colour: null }

describe('entryContextSchema', () => {
  it.each([
    [month, '2026-10'],
    [date, '2026-10-01'],
    [date, '2024-02-29'],
    [tag, 'work'],
    [tag, '2026-13'],
  ])('accepts %s %s', (contextType, contextId) => {
    const context = { contextType, contextId }
    expect(entryContextSchema.parse(context)).toEqual(context)
  })

  it.each([
    [month, 'foo'],
    [month, '2026-1'],
    [month, '2026-13'],
    [month, '2026-10-01'],
    [date, '2026-10'],
    [date, '2025-02-29'],
    [date, '2026-02-31'],
    [tag, ''],
    ['year', '2026'],
  ])('rejects %s %s', (contextType, contextId) => {
    const result = entryContextSchema.safeParse({ contextType, contextId })
    expect(result.success).toBe(false)
  })
})

describe('getEntryContext', () => {
  it("gets the entry's month and date", () => {
    const entry = { date: '2026-10-01T00:30' }

    expect(getEntryContext(entry, month)).toEqual({
      contextType: month,
      contextId: '2026-10',
    })
    expect(getEntryContext(entry, date)).toEqual({
      contextType: date,
      contextId: '2026-10-01',
    })
  })
})

describe('getEntryContextTitle', () => {
  it.each([
    [month, '2026-10', 'October, 2026'],
    [date, '2026-10-01', '1 October 2026'],
    [tag, 'work', 'work'],
  ])('titles %s %s', (contextType, contextId, title) => {
    expect(getEntryContextTitle({ contextType, contextId })).toBe(title)
  })
})

describe('getEntryContextAfterEdit', () => {
  const entry = { date: '2026-09-15T09:00', tags: [work] }

  it.each([
    ['stays in the same month', month, '2026-09', month, '2026-09'],
    ['stays on the same date', date, '2026-09-15', date, '2026-09-15'],
    ['stays under the same tag', tag, 'work', tag, 'work'],
    ['follows to the new month', month, '2026-10', month, '2026-09'],
    ['follows to the new date', date, '2026-10-01', date, '2026-09-15'],
    ['uses the date without the tag', tag, 'home', date, '2026-09-15'],
  ])('%s', (_name, fromType, fromId, contextType, contextId) => {
    expect(
      getEntryContextAfterEdit(entry, {
        contextType: fromType,
        contextId: fromId,
      }),
    ).toEqual({ contextType, contextId })
  })
})
