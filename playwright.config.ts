import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
// 已有 dev server 在跑時（Vite 不允許同專案開第二個 dev process），
// 可用 E2E_BASE_URL 指向它，不再另外啟動。
const EXTERNAL = process.env.E2E_BASE_URL
const BASE_URL = EXTERNAL ?? `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  // PWA 測試需要 build 後的 preview，改由 playwright.pwa.config.ts 執行。
  testIgnore: '**/*.pwa.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['./e2e/markdownReporter.ts']],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] },
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: ['**/*.mobile.spec.ts', '**/*.pwa.spec.ts'] },
    { name: 'phone-chromium', use: { ...devices['Pixel 7'] }, testMatch: '**/*.mobile.spec.ts' },
  ],
  webServer: EXTERNAL
    ? undefined
    : {
        command: `pnpm exec vite --port ${PORT} --strictPort`,
        url: BASE_URL,
        // 本機沿用既有的 dev server；GitHub Actions 上一定是全新環境。
        reuseExistingServer: !process.env.GITHUB_ACTIONS,
      },
})
