import { z } from 'zod'

import type { Prompt } from '~/generated/prisma/client'

export const promptIdSchema = z.number().int().positive()

export const promptSchema = z.object({
  name: z.string().trim().max(100, 'Name must be 100 characters or less'),
  body: z
    .string()
    .trim()
    .min(1, 'Prompt is required')
    .max(2000, 'Prompt must be 2,000 characters or less'),
})

export const createPromptSchema = z.object({
  input: promptSchema,
})

export const updatePromptSchema = z.object({
  id: promptIdSchema,
  input: promptSchema,
})

export type PromptInput = z.infer<typeof promptSchema>

/** Get a single line to show a prompt as, e.g. in a list. Can be long, so it should be truncated. */
export function getPromptLabel({
  name,
  body,
}: Pick<Prompt, 'name' | 'body'>): string {
  return name ?? body.replace(/\s+/g, ' ')
}

export function comparePrompts(
  a: Pick<Prompt, 'name' | 'body'>,
  b: Pick<Prompt, 'name' | 'body'>,
): number {
  return getPromptLabel(a).localeCompare(getPromptLabel(b))
}

export function matchesPrompt(
  { name, body }: Pick<Prompt, 'name' | 'body'>,
  query: string,
): boolean {
  const normalizedQuery = query.trim().toLowerCase()
  return [name ?? '', body].some((text) =>
    text.toLowerCase().includes(normalizedQuery),
  )
}

/** Whether another prompt already has this name, ignoring case. Unnamed prompts never clash. */
export function isPromptNameTaken(
  prompts: Array<Pick<Prompt, 'id' | 'name'>>,
  name: string,
  /** The prompt being renamed */
  id?: number,
): boolean {
  const normalizedName = name.trim().toLowerCase()
  return (
    normalizedName !== '' &&
    prompts.some(
      (prompt) =>
        prompt.id !== id && prompt.name?.toLowerCase() === normalizedName,
    )
  )
}
