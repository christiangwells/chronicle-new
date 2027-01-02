import { useSuspenseQuery } from '@tanstack/react-query'
import { createServerFn, useServerFn } from '@tanstack/react-start'

import { prisma } from '~/db'
import { comparePrompts } from '~/features/prompts/lib'
import type { PromptWithCount } from '~/features/prompts/types'
import { authMiddleware } from '~/lib/auth/middleware'

/** Get all of the user's prompts, including archived ones. */
export const getPrompts = createServerFn()
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<PromptWithCount[]> => {
    const userId = context.session.user.id

    const prompts = await prisma.prompt.findMany({
      where: { userId },
      include: { _count: { select: { entries: true } } },
    })

    return prompts
      .map(({ _count, ...prompt }) => ({
        ...prompt,
        entryCount: _count.entries,
      }))
      .sort(comparePrompts)
  })

export function useGetPromptsSuspenseQuery() {
  const getUserPrompts = useServerFn(getPrompts)
  return useSuspenseQuery({
    queryKey: ['prompts'],
    queryFn: () => getUserPrompts(),
  })
}
