import { createServerFn } from '@tanstack/react-start'

import { prisma } from '~/db'
import { authMiddleware } from '~/lib/auth/middleware'

export const deleteEntry = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator((data: { id: number }) => data)
  .handler(async ({ context, data: { id } }) => {
    const userId = context.session.user.id

    await prisma.entry.delete({
      where: { id, authorId: userId },
    })
  })
