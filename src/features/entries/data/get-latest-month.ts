import { createServerFn } from '@tanstack/react-start'

import { prisma } from '~/db'
import {
  type EntryContext,
  getEntryContext,
} from '~/features/entries/lib/entry-context'
import { EntryContextType } from '~/features/entries/types'
import { authMiddleware } from '~/lib/auth/middleware'

export const getLatestEntryMonth = createServerFn()
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<EntryContext | null> => {
    const userId = context.session.user.id

    const latestEntry = await prisma.entry.findFirst({
      where: { authorId: userId },
      orderBy: { date: 'desc' },
    })

    if (!latestEntry) {
      return null
    }

    return getEntryContext(latestEntry, EntryContextType.month)
  })
