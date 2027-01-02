import { prisma } from '~/db'
import type { Prompt } from '~/generated/prisma/client'

import { isPromptNameTaken, type PromptInput } from '.'

// Server only, so this isn't exported from `./index`, which is also used by client components.

/** Create a prompt. Expects `input` to have been validated already. */
export async function saveNewPrompt(
  userId: string,
  input: PromptInput,
): Promise<Prompt> {
  await checkName(userId, input.name)

  return prisma.prompt.create({ data: { ...getPromptFields(input), userId } })
}

/** Update a user's prompt. Expects `input` to have been validated already. */
export async function saveExistingPrompt(
  userId: string,
  id: number,
  input: PromptInput,
): Promise<Prompt> {
  await checkName(userId, input.name, id)

  return prisma.prompt.update({
    where: { id, userId },
    data: getPromptFields(input),
  })
}

function getPromptFields({ name, body }: PromptInput) {
  return { name: name || null, body }
}

/** Includes archived prompts, so that they can always be restored. */
async function checkName(userId: string, name: string, id?: number) {
  const prompts = await prisma.prompt.findMany({
    where: { userId },
    select: { id: true, name: true },
  })

  if (isPromptNameTaken(prompts, name, id)) {
    throw new Error('Another prompt already has this name')
  }
}
