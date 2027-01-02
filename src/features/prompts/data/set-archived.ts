import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { prisma } from '~/db'
import { promptIdSchema } from '~/features/prompts/lib'
import type { Prompt } from '~/generated/prisma/client'
import { authMiddleware } from '~/lib/auth/middleware'

/** Archive or restore a prompt. */
export const setPromptArchived = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: promptIdSchema, archived: z.boolean() }))
  .handler(({ context, data: { id, archived } }): Promise<Prompt> => {
    const userId = context.session.user.id

    return prisma.prompt.update({
      where: { id, userId },
      data: { archivedAt: archived ? new Date() : null },
    })
  })
