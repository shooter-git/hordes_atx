// Playing with friends, in two or more real pages with a relay between them,
// and an installed game changing over to a new release: npm run smoke:friends.
// It needs a build that knows the relay's address, so it makes one of its own
// beside dist.
import { defineConfig } from '@playwright/test'
import base from './playwright.config'

const page = 'http://127.0.0.1:4181'
const relay = 47990
export default defineConfig({
  ...base,
  fullyParallel: true,
  // One test at a time has the whole machine. With two, a page could stand still
  // for so long that the relay took it for gone, and its friend ran the game.
  workers: 1,
  // Generous limits: GitHub's machines can be half as fast from one run to the
  // next, and these are here to end what is stuck, not what is slow.
  timeout: 360_000,
  expect: { timeout: 60_000 },
  testMatch: ['**/friends.browser.ts', '**/update.browser.ts'],
  use: { ...base.use, baseURL: page },
  webServer: [
    {
      command: `npx vite build --outDir .cache/friends --logLevel error && npx vite preview --outDir .cache/friends --host 127.0.0.1 --port 4181 --strictPort`,
      env: { VITE_RELAY: `ws://127.0.0.1:${relay}/`, NODE_OPTIONS: '--max-old-space-size=8192' },
      url: page,
      timeout: 180_000,
      reuseExistingServer: false,
    },
    {
      command: 'npm run relay',
      env: { PORT: String(relay), ORIGINS: page },
      url: `http://127.0.0.1:${relay}/health`,
      reuseExistingServer: false,
    },
  ],
})
