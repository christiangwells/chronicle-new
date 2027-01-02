import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { prisma } from '~/db'
import { promptIdSchema } from '~/features/prompts/lib'
import { authMiddleware } from '~/lib/auth/middleware'

/** Delete a prompt that has no entries. Ones that do can only be archived. */
export const deletePrompt = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: promptIdSchema }))
  .handler(async ({ context, data: { id } }): Promise<void> => {
    const userId = context.session.user.id

    const entryCount = await prisma.entry.count({
      where: { promptId: id, authorId: userId },
    })
    if (entryCount > 0) {
      throw new Error('This prompt has entries, so it can only be archived')
    }

    await prisma.prompt.delete({ where: { id, userId } })
  })
