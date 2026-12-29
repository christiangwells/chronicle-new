import { randomUUID } from 'node:crypto'

import type { z } from 'zod'

import { prisma } from '~/db'

let currentUserId: string | undefined

/** Create a user, and run server functions as them from now on. */
export async function createTestUser(): Promise<string> {
  const id = randomUUID()
  await prisma.user.create({
    data: { id, name: 'Test', email: `${id}@example.com` },
  })
  currentUserId = id
  return id
}

type Validator = z.ZodType | ((data: unknown) => unknown)
type Handler = (options: { context: unknown; data: unknown }) => unknown

/**
 * Stand-in for `createServerFn` that calls the handler directly, as the current test user. It runs
 * the validator, but not middleware.
 */
export function createTestServerFn() {
  let validate = (data: unknown) => data

  const builder = {
    middleware: () => builder,
    validator: (validator: Validator) => {
      validate =
        typeof validator === 'function'
          ? validator
          : (data) => validator.parse(data)
      return builder
    },
    handler: (handler: Handler) => async (options?: { data: unknown }) =>
      await handler({
        context: { session: { user: { id: currentUserId } } },
        data: validate(options?.data),
      }),
  }

  return builder
}
