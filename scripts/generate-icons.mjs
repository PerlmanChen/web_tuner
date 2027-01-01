// 以 Playwright 的 Chromium 把 public/icon.svg 轉成 PWA 需要的 PNG 圖示。
// 用既有的開發相依即可，不必為了轉檔再引入 sharp 之類的套件。
// 用法：node scripts/generate-icons.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const OUT_DIR = new URL('../public/icons/', import.meta.url)
const SOURCE = new URL('../public/icon.svg', import.meta.url)

/** maskable 圖示的安全區：圖案縮到 80%，四周留白由底色填滿。 */
const TARGETS = [
  { file: 'icon-192.png', size: 192, inset: 0 },
  { file: 'icon-512.png', size: 512, inset: 0 },
  { file: 'icon-maskable-512.png', size: 512, inset: 0.1 },
]

const page = async (browser, svg, size, inset) => {
  const p = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })
  const pad = Math.round(size * inset)
  await p.setContent(
    `<!doctype html><html><body style="margin:0;background:#101418">
       <div style="width:${size}px;height:${size}px;display:grid;place-items:center">
         <div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${svg}</div>
       </div>
     </body></html>`,
    { waitUntil: 'load' },
  )
  return p
}

const svg = (await readFile(SOURCE, 'utf8')).replace('<svg', '<svg width="100%" height="100%"')
await mkdir(OUT_DIR, { recursive: true })

const browser = await chromium.launch()
for (const { file, size, inset } of TARGETS) {
  const p = await page(browser, svg, size, inset)
  const png = await p.screenshot({ type: 'png' })
  await writeFile(new URL(file, OUT_DIR), png)
  await p.close()
  console.log(`${file} (${size}x${size}${inset ? ', maskable' : ''})`)
}
await browser.close()

// Apple touch icon 需要不透明底色，沿用 512 的設計縮到 180。
const applePage = await page(await chromium.launch(), svg, 180, 0.06)
await writeFile(new URL('apple-touch-icon.png', OUT_DIR), await applePage.screenshot({ type: 'png' }))
await applePage.context().browser()?.close()
console.log('apple-touch-icon.png (180x180)')
