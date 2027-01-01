import dayjs from 'dayjs'
import { z } from 'zod'

import type { Prisma } from '~/generated/prisma/client'
import { assertUnreachable } from '~/lib/utils'

import { EntryContextType, type EntryWithTags } from '../types'

/** Rejects ids that can never be valid, e.g. 2026-13 or 2026-02-31. */
export const entryContextSchema = z.discriminatedUnion('contextType', [
  z.object({
    contextType: z.literal(EntryContextType.month),
    contextId: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  }),
  z.object({
    contextType: z.literal(EntryContextType.date),
    contextId: z.iso.date(),
  }),
  z.object({
    contextType: z.literal(EntryContextType.tag),
    contextId: z.string().min(1),
  }),
])

/** The month, date or tag that entries are browsed by. Matches the route's params. */
export interface EntryContext {
  contextType: EntryContextType
  contextId: string
}

/** Get the month or date that an entry is in. */
export function getEntryContext(
  entry: Pick<EntryWithTags, 'date'>,
  contextType: EntryContextType.month | EntryContextType.date,
): EntryContext {
  const length = contextType === EntryContextType.month ? 7 : 10
  return { contextType, contextId: entry.date.slice(0, length) }
}

export function isInEntryContext(
  entry: Pick<EntryWithTags, 'date' | 'tags'>,
  { contextType, contextId }: EntryContext,
): boolean {
  switch (contextType) {
    case EntryContextType.month:
    case EntryContextType.date:
      return getEntryContext(entry, contextType).contextId === contextId
    case EntryContextType.tag:
      return entry.tags.some((tag) => tag.text === contextId)
    default:
      assertUnreachable(contextType)
  }
}

/** The query equivalent of `isInEntryContext`. */
export function getEntryContextWhere({
  contextType,
  contextId,
}: EntryContext): Prisma.EntryWhereInput {
  switch (contextType) {
    case EntryContextType.month:
    case EntryContextType.date:
      return { date: { startsWith: contextId } }
    case EntryContextType.tag:
      return { tags: { some: { text: contextId } } }
    default:
      assertUnreachable(contextType)
  }
}

export function getEntryContextTitle({
  contextType,
  contextId,
}: EntryContext): string {
  switch (contextType) {
    case EntryContextType.month:
      return dayjs(contextId).format('MMMM, YYYY')
    case EntryContextType.date:
      return dayjs(contextId).format('D MMMM YYYY')
    case EntryContextType.tag:
      return contextId
    default:
      assertUnreachable(contextType)
  }
}

/**
 * Get where to show an entry after it was edited in `context`. Follows the entry to its new month
 * or date if it moved, or falls back to its date if the context's tag was removed.
 */
export function getEntryContextAfterEdit(
  entry: Pick<EntryWithTags, 'date' | 'tags'>,
  context: EntryContext,
): EntryContext {
  if (isInEntryContext(entry, context)) return context

  return getEntryContext(
    entry,
    context.contextType === EntryContextType.tag
      ? EntryContextType.date
      : context.contextType,
  )
}
