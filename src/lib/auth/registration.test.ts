import { afterEach, describe, expect, it, vi } from 'vitest'

import { prisma } from '~/db'

function signUp(email: string) {
  return import('.').then(({ auth }) =>
    auth.api.signUpEmail({
      body: { email, name: 'Test', password: 'testing123' },
    }),
  )
}

describe('registration', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it.each([undefined, '', 'false', 'TRUE', '1'])(
    'is closed when ALLOW_REGISTRATION is %j',
    async (value) => {
      vi.stubEnv('ALLOW_REGISTRATION', value)
      const email = `closed-${value}@example.com`

      await expect(signUp(email)).rejects.toThrow(/sign up is not enabled/i)
      expect(await prisma.user.count({ where: { email } })).toBe(0)
    },
  )

  it('is open when ALLOW_REGISTRATION is "true"', async () => {
    vi.stubEnv('ALLOW_REGISTRATION', 'true')
    const email = 'open@example.com'

    await signUp(email)
    expect(await prisma.user.count({ where: { email } })).toBe(1)
  })
})
