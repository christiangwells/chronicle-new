import { createServerFn } from '@tanstack/react-start'

import { prisma } from '~/db'
import type { EntryWithTags } from '~/features/entries/types'
import { authMiddleware } from '~/lib/auth/middleware'

export const getEntriesByMonth = createServerFn()
  .middleware([authMiddleware])
  .validator((data: { month: string }) => data)
  .handler(async ({ context, data: { month } }): Promise<EntryWithTags[]> => {
    const userId = context.session.user.id

    return prisma.entry.findMany({
      where: {
        authorId: userId,
        date: { startsWith: month },
      },
      orderBy: { date: 'desc' },
      include: { tags: true },
    })
  })
