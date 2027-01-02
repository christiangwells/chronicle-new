import { createFileRoute } from '@tanstack/react-router'
import { json } from '@tanstack/react-start'

import { prisma } from '~/db'
import { logger, loggerMiddleware } from '~/lib/logger'

export const Route = createFileRoute('/health')({
  server: {
    middleware: [loggerMiddleware],
    handlers: {
      GET: async () => {
        // Anyone can request this, so don't include any details
        return (await isDatabaseAvailable())
          ? json({ status: 'healthy' })
          : json({ status: 'unhealthy' }, { status: 503 })
      },
    },
  },
})

async function isDatabaseAvailable(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`
    return true
  } catch (error) {
    logger.error(error, 'Error checking database health')
    return false
  }
}
