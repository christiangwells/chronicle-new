import { faker } from '@faker-js/faker'
import dayjs, { type Dayjs } from 'dayjs'

import { prisma } from '~/db'
import type { EntryInput } from '~/features/entries/lib'
import { saveNewEntry } from '~/features/entries/lib/save-entry'
import { type Prompt, type Tag } from '~/generated/prisma/client'
import { auth } from '~/lib/auth'
import { isRegistrationAllowed } from '~/lib/auth/registration'
import { toDateTimeLocal } from '~/lib/dates'

async function main() {
  // Check before clearing anything, as creating the users would fail
  if (!isRegistrationAllowed()) {
    throw new Error('Set ALLOW_REGISTRATION=true in .env.local to seed')
  }

  console.log('🌱 Seeding database...')

  // Clear existing data
  await clearTables()

  const mainUserId = await createUsers()

  const tags = await createTags(mainUserId)

  const prompts = await createPrompts(mainUserId)

  await createEntries(mainUserId, tags, prompts)

  console.log(`✅ Created seed`)
}

function clearTables() {
  return prisma.$transaction([
    prisma.entry.deleteMany(),
    prisma.tag.deleteMany(),
    prisma.prompt.deleteMany(),
    prisma.user.deleteMany(),
  ])
}

/**
 * Create 2 users - the first being the main test user, and an extraneous one to test ownership rules.
 */
async function createUsers() {
  const { user } = await auth.api.signUpEmail({
    body: {
      email: 'test@email.com',
      password: 'testing123',
      name: 'test',
    },
  })
  await auth.api.signUpEmail({
    body: {
      email: 'test2@email.com',
      password: 'testing123',
      name: faker.person.firstName(),
    },
  })

  return user.id
}

async function createTags(userId: string) {
  return prisma.tag.createManyAndReturn({
    data: Array.from({ length: 5 }, (_v, k) => k + 1).map((id) => ({
      id,
      text: faker.word.noun(),
      userId,
    })),
  })
}

function createPrompts(userId: string) {
  return prisma.prompt.createManyAndReturn({
    data: [
      { name: 'Gratitude', body: 'What are three things I am grateful for?' },
      {
        name: 'Weekly review',
        body: 'Looking back on this week:\n- What went well?\n- What was hard?\n- What do I want to change?',
      },
      { body: 'What would I tell myself from a year ago?' },
      {
        name: 'Morning pages',
        body: 'Write whatever comes to mind, without stopping.',
        archivedAt: new Date(),
      },
    ].map((prompt) => ({ ...prompt, userId })),
  })
}

async function createEntries(
  userId: string,
  allTags: Tag[],
  allPrompts: Prompt[],
) {
  // Start from yesterday, so any new entries are guaranteed to be the latest
  const startDate = dayjs().subtract(1, 'day').startOf('day')

  // go back 1000 days

  for (const i of [...Array(1000).keys()]) {
    // 20% chance we don't use this day (user skipped a day)
    if (Math.random() <= 0.2) {
      continue
    }

    const currentDate = startDate.subtract(i, 'days')
    // Can't create many because it doesn't allow many-to-many foreign keys
    await saveNewEntry(
      userId,
      createEntryInput(currentDate, allTags, allPrompts),
    )
  }
}

function createEntryInput(
  day: Dayjs,
  allTags: Tag[],
  allPrompts: Prompt[],
): EntryInput {
  const date = toDateTimeLocal(
    faker.date.between({
      from: day.toISOString(),
      to: day.endOf('day').toISOString(),
    }),
  )

  const title = faker.lorem.words({ min: 0, max: 5 })

  const paragraphCount = faker.number.int({ min: 1, max: 5 })
  const text = Array.from({ length: paragraphCount })
    .map(() => `<p>${faker.lorem.paragraph({ min: 1, max: 10 })}</p>`)
    .join('')

  const tags = faker.helpers
    .arrayElements(allTags, { min: 0, max: 3 })
    .map(({ id, text: tagText }) => ({
      type: 'existing' as const,
      id,
      text: tagText,
    }))

  // 20% chance of using a prompt
  const promptId =
    Math.random() <= 0.2 ? faker.helpers.arrayElement(allPrompts).id : null

  return { date, title, text, tags, promptId }
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
