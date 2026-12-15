import { existsSync } from 'node:fs'
import { chromium, defineConfig } from '@playwright/test'

const localBrowser = !existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
  ? '/usr/bin/chromium' : undefined
const url = process.env.ATX_BASE_URL
const baseURL = url || 'http://127.0.0.1:4173'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  reporter: 'list',
  timeout: 180_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL,
    viewport: { width: 960, height: 540 },
    screenshot: 'only-on-failure',
    video: process.env.ATX_REVIEW === '1' ? {mode: 'on', size: {width: 960, height: 540}} : 'off',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || localBrowser,
      args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
    }
  },
  webServer: url ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL, reuseExistingServer: false
  }
})
