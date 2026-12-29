import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

/**
 * Point `~/db` at a temporary database with the current schema. It's shared between test files, so
 * tests should create their own user (see `createTestUser`) instead of clearing tables.
 */
export default function setup() {
  const directory = mkdtempSync(path.join(tmpdir(), 'chronicle-test-'))

  process.env.DATABASE_URL = `file:${path.join(directory, 'test.db')}`
  // Far from UTC, so that accidental timezone conversions fail tests
  process.env.TZ = 'Australia/Melbourne'

  execFileSync('node_modules/.bin/prisma', ['db', 'push'], { stdio: 'pipe' })

  return () => rmSync(directory, { recursive: true, force: true })
}
