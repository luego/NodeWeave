import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173'
export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : undefined,
  use: { baseURL, browserName: 'chromium' },
  webServer: {
    command: process.env.NODEWEAVE_PREVIEW === '1'
      ? 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort'
      : 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
  },
})
