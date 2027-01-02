import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { prisma } from '~/db'
import {
  entryContextSchema,
  isInEntryContext,
} from '~/features/entries/lib/entry-context'
import type { EntryWithPrompt } from '~/features/entries/types'
import { authMiddleware } from '~/lib/auth/middleware'

export const getEntryByUuid = createServerFn()
  .middleware([authMiddleware])
  .validator(
    z.object({ uuid: z.string(), entryContext: entryContextSchema.optional() }),
  )
  .handler(
    async ({
      context,
      data: { uuid, entryContext },
    }): Promise<EntryWithPrompt> => {
      const userId = context.session.user.id

      const entry = await prisma.entry.findUniqueOrThrow({
        where: { uuid, authorId: userId },
        // TODO: this is not the order the tags were selected, which will look off a little bit
        // This is preferable to id which will be order of when they were created (globally for
        // the user) but ideally it would be selection order. Would need to make a custom many-
        // to-many table for that, which makes things a little less nice and simple in prisma.
        // Will also need to do this for other queries on entries
        include: { tags: { orderBy: { text: 'asc' } }, prompt: true },
      })

      // If this is being retrieved as part of a context, validate that it belongs there. This avoids
      // things like navigating to a month and an entry that is not inside that month, and dealing
      // with any UX weirdness that arises from that.
      if (entryContext && !isInEntryContext(entry, entryContext)) {
        throw notFound()
      }

      return entry
    },
  )
