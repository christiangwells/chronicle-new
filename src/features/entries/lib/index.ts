import { z } from 'zod'

import { tagInputSchema } from '~/features/tags/lib'

// Entry dates are stored as written, so they must not have an offset or a "Z"
const entryDateSchema = z.iso
  .datetime({
    local: true,
    precision: -1, // minutes
    error: 'A valid date is required',
  })
  .refine((date) => !date.endsWith('Z'), { error: 'A valid date is required' })

export const entrySchema = z
  .object({
    date: entryDateSchema,
    title: z.string(),
    text: z.string(),
    tags: z.array(tagInputSchema),
    promptId: z.number().int().positive().nullable(),
  })
  .superRefine(({ tags }, context) => {
    const tagNames = new Set<string>()

    tags.forEach((tag, index) => {
      const normalizedText = tag.text.trim().toLowerCase()
      if (tagNames.has(normalizedText)) {
        context.addIssue({
          code: 'custom',
          message: 'Tags must be unique',
          path: ['tags', index],
        })
      }
      tagNames.add(normalizedText)
    })
  })

export const createEntrySchema = z.object({
  input: entrySchema,
})

export const updateEntrySchema = z.object({
  id: z.number().int().positive(),
  input: entrySchema,
})

export type EntryInput = z.infer<typeof entrySchema>
