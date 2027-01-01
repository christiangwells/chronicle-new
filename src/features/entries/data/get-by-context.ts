import { createServerFn } from '@tanstack/react-start'

import { prisma } from '~/db'
import {
  entryContextSchema,
  getEntryContextWhere,
} from '~/features/entries/lib/entry-context'
import type { EntryWithTags } from '~/features/entries/types'
import { authMiddleware } from '~/lib/auth/middleware'

export const getEntriesByContext = createServerFn()
  .middleware([authMiddleware])
  .validator(entryContextSchema)
  .handler(async ({ context, data }): Promise<EntryWithTags[]> => {
    const userId = context.session.user.id

    return prisma.entry.findMany({
      where: { ...getEntryContextWhere(data), authorId: userId },
      orderBy: { date: 'desc' },
      include: { tags: true },
    })
  })
