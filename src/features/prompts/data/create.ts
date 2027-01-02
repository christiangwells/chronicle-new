import { createServerFn } from '@tanstack/react-start'

import { createPromptSchema } from '~/features/prompts/lib'
import { saveNewPrompt } from '~/features/prompts/lib/save-prompt'
import type { Prompt } from '~/generated/prisma/client'
import { authMiddleware } from '~/lib/auth/middleware'

export const createPrompt = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(createPromptSchema)
  .handler(({ context, data: { input } }): Promise<Prompt> =>
    saveNewPrompt(context.session.user.id, input),
  )
