import { afterEach, describe, expect, it, vi } from 'vitest'

import { prisma } from '~/db'

import { Route } from './health'

vi.mock('~/lib/logger', () => ({
  logger: { error: vi.fn() },
  loggerMiddleware: {},
}))

async function getHealth(): Promise<Response> {
  const { handlers } = Route.options.server as unknown as {
    handlers: { GET: () => Promise<Response> }
  }
  return await handlers.GET()
}

describe('/health', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('succeeds when the database is available', async () => {
    const response = await getHealth()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'healthy' })
  })

  it('fails without details when the database is unavailable', async () => {
    vi.spyOn(prisma, '$queryRaw').mockRejectedValue(new Error('secret path'))

    const response = await getHealth()

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ status: 'unhealthy' })
  })
})
