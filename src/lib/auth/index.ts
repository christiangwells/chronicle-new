import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { tanstackStartCookies } from 'better-auth/tanstack-start'

import { prisma } from '~/db'

import { isRegistrationAllowed } from './registration'

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'sqlite',
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: !isRegistrationAllowed(),
  },
  plugins: [tanstackStartCookies()],
})
