import { prisma } from '~/db'
import type { TagInput } from '~/features/tags/lib'
import { htmlToPlainText } from '~/lib/html'

import type { EntryWithTags } from '../types'

import type { EntryInput } from '.'

// Server only, so this isn't exported from `./index`, which is also used by client components.

/** Create an entry. Expects `input` to have been validated already. */
export async function saveNewEntry(
  userId: string,
  input: EntryInput,
): Promise<EntryWithTags> {
  const { existingTags, newTags } = await resolveTags(userId, input.tags)

  return prisma.entry.create({
    data: {
      ...getEntryFields(input),
      authorId: userId,
      tags: { connect: existingTags, connectOrCreate: newTags },
    },
    include: { tags: { orderBy: { text: 'asc' } } },
  })
}

/** Update a user's entry, replacing its tags. Expects `input` to have been validated already. */
export async function saveExistingEntry(
  userId: string,
  id: number,
  input: EntryInput,
): Promise<EntryWithTags> {
  const { existingTags, newTags } = await resolveTags(userId, input.tags)

  return prisma.entry.update({
    where: { id, authorId: userId },
    data: {
      ...getEntryFields(input),
      tags: { set: existingTags, connectOrCreate: newTags },
    },
    include: { tags: { orderBy: { text: 'asc' } } },
  })
}

function getEntryFields({ date, title, text }: EntryInput) {
  return {
    date,
    title: title.trim() || null,
    text,
    plainText: htmlToPlainText(text),
  }
}

/** Split tags into those the user already has, ignoring case, and those to create. */
async function resolveTags(userId: string, tags: TagInput[]) {
  const userTags = await prisma.tag.findMany({ where: { userId } })
  const userTagIds = new Set(userTags.map((tag) => tag.id))
  const idsByText = new Map(
    userTags.map((tag) => [tag.text.toLowerCase(), tag.id]),
  )
  const existingTags: Array<{ id: number }> = []
  const newTags: Array<{
    where: { text_userId: { text: string; userId: string } }
    create: { text: string; userId: string }
  }> = []

  for (const tag of tags) {
    if (tag.type === 'existing' && !userTagIds.has(tag.id)) {
      throw new Error('One or more tags do not belong to this user')
    }

    const id =
      tag.type === 'existing' ? tag.id : idsByText.get(tag.text.toLowerCase())

    if (id !== undefined) {
      existingTags.push({ id })
    } else {
      const newTag = { text: tag.text, userId }
      newTags.push({ where: { text_userId: newTag }, create: newTag })
    }
  }

  return { existingTags, newTags }
}
