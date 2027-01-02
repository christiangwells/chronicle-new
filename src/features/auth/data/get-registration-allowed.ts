import { createServerFn } from '@tanstack/react-start'

import { isRegistrationAllowed } from '~/lib/auth/registration'

// No `authMiddleware`, as this is for people who haven't logged in yet
export const getRegistrationAllowed = createServerFn().handler(
  (): Promise<boolean> => Promise.resolve(isRegistrationAllowed()),
)
