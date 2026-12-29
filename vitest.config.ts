import { defineConfig } from 'vitest/config'

// Separate from `vite.config.ts` as the app's plugins (e.g. Tanstack Start, Nitro) aren't for tests
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    globalSetup: './src/test/global-setup.ts',
  },
})
