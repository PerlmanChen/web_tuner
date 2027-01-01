import { defineConfig, devices } from '@playwright/test'

// PWA 行為（service worker、離線、manifest）只有 build 後的產物才有，
// dev server 不註冊 service worker，所以另開一組設定跑 vite preview。
const PORT = 4174

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pwa.spec.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['./e2e/markdownReporter.ts']],
  use: {
    baseURL: `http://localhost:${PORT}${process.env.BASE_PATH ?? '/'}`,
    trace: 'retain-on-failure',
    launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] },
  },
  projects: [{ name: 'preview-chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}${process.env.BASE_PATH ?? '/'}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
