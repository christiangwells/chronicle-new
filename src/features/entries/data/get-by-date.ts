import { createServerFn } from '@tanstack/react-start'

import { prisma } from '~/db'
import type { EntryWithTags } from '~/features/entries/types'
import { authMiddleware } from '~/lib/auth/middleware'

export const getEntriesByDate = createServerFn()
  .middleware([authMiddleware])
  .validator((data: { date: string }) => data)
  .handler(async ({ context, data: { date } }): Promise<EntryWithTags[]> => {
    const userId = context.session.user.id

    return prisma.entry.findMany({
      where: {
        authorId: userId,
        date: { startsWith: date },
      },
      orderBy: { date: 'desc' },
      include: { tags: true },
    })
  })
