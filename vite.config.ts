import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// GitHub Pages 會把網站放在 /<repo>/ 之下，base、manifest 的 scope 與
// start_url 都由這一個值決定。
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 更新要由使用者同意才套用，不打斷正在進行的調音。
      registerType: 'prompt',
      // App 自己 import virtual:pwa-register 來註冊，不需要再注入 registerSW.js
      //（會重複註冊，而且該檔不在 precache 內，離線時會抓不到）。
      injectRegister: null,
      includeAssets: ['icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Tuner',
        short_name: 'Tuner',
        description: 'Offline chromatic and instrument tuner for violin, viola, cello, guitar and ukulele.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        background_color: '#101418',
        theme_color: '#101418',
        categories: ['music', 'utilities'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 安裝後立即接管目前頁面，否則「載入一次後馬上離線重載」會繞過
        // service worker。skipWaiting 維持 false，更新仍由使用者同意才套用。
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}', 'scripts/**/*.ts'],
      exclude: ['src/test/**', 'src/main.tsx', 'src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
      reporter: ['text', 'text-summary', 'lcov'],
    },
  },
})
