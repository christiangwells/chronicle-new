import type { Prompt } from '~/generated/prisma/client'

export type PromptWithCount = Prompt & { entryCount: number }
