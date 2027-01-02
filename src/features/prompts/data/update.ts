import { createServerFn } from '@tanstack/react-start'

import { updatePromptSchema } from '~/features/prompts/lib'
import { saveExistingPrompt } from '~/features/prompts/lib/save-prompt'
import type { Prompt } from '~/generated/prisma/client'
import { authMiddleware } from '~/lib/auth/middleware'

export const updatePrompt = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(updatePromptSchema)
  .handler(({ context, data: { id, input } }): Promise<Prompt> =>
    saveExistingPrompt(context.session.user.id, id, input),
  )
