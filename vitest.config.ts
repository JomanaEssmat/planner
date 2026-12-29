import { defineConfig } from 'vitest/config'

/** Separate from vite.config.ts: the tests need no PWA, React or Tailwind plugins. */
export default defineConfig({
  test: { include: ['src/**/*.test.ts'], setupFiles: ['src/test/setup.ts'] },
})
