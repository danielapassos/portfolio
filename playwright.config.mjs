import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:3187'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 720, height: 900 },
    deviceScaleFactor: 2,
    locale: 'en-US',
    colorScheme: 'light',
    reducedMotion: 'no-preference',
  },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3187',
    url: baseURL,
    reuseExistingServer: false,
  },
})
