// 驗證 build 產物在 GitHub Pages 子路徑下可正常運作：
// 所有資產連結、manifest 的 scope/start_url 與 service worker 的 precache
// 都必須帶上 BASE_PATH。
// 用法：BASE_PATH=/tuner/ node scripts/verify-base-path.mjs [distDir]
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const base = process.env.BASE_PATH ?? '/'
const dist = process.argv[2] ?? 'dist'
const problems = []

const read = (file) => readFileSync(join(dist, file), 'utf8')
const check = (condition, message) => {
  if (!condition) problems.push(message)
}

// 1. index.html 的資產連結
const html = read('index.html')
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1])
const localRefs = refs.filter((r) => !/^(https?:|data:|mailto:|#)/.test(r))
check(localRefs.length > 0, 'index.html 找不到任何本地資產連結')
for (const ref of localRefs) {
  check(ref.startsWith(base), `index.html 的連結未帶 base：${ref}`)
  const file = ref.slice(base.length).split('?')[0]
  check(existsSync(join(dist, file)), `index.html 參照的檔案不存在：${file}`)
}

// 2. manifest 的 scope 與 start_url
const manifestRef = localRefs.find((r) => r.endsWith('.webmanifest'))
check(Boolean(manifestRef), 'index.html 沒有 manifest 連結')
if (manifestRef) {
  const manifest = JSON.parse(read(manifestRef.slice(base.length)))
  check(manifest.scope === base, `manifest.scope 應為 ${base}，實際為 ${manifest.scope}`)
  check(manifest.start_url === base, `manifest.start_url 應為 ${base}，實際為 ${manifest.start_url}`)
  check(Array.isArray(manifest.icons) && manifest.icons.length >= 3, 'manifest 圖示數量不足')
  for (const icon of manifest.icons ?? []) {
    check(existsSync(join(dist, icon.src)), `manifest 圖示不存在：${icon.src}`)
  }
}

// 3. service worker：precache 以相對路徑解析到 sw.js 所在目錄（也就是 base），
//    所以不能有開頭的 /；navigateFallback 則必須是帶 base 的絕對路徑。
check(existsSync(join(dist, 'sw.js')), '找不到 sw.js')
if (existsSync(join(dist, 'sw.js'))) {
  const sw = read('sw.js')
  const precached = [...sw.matchAll(/url:"([^"]+)"/g)].map((m) => m[1])
  check(precached.length > 0, 'sw.js 的 precache 是空的')
  check(precached.includes('index.html'), 'sw.js 的 precache 沒有 index.html')
  for (const url of precached) {
    check(!url.startsWith('/'), `precache 項目是絕對路徑，子路徑下會指錯：${url}`)
    check(existsSync(join(dist, url.split('?')[0])), `precache 項目的檔案不存在：${url}`)
  }
  check(
    sw.includes(`createHandlerBoundToURL("${base}index.html")`),
    `sw.js 的 navigateFallback 未帶 base（預期 ${base}index.html）`,
  )
}

// 4. 不應該有絕對根路徑的資產（base 不是根目錄時）
if (base !== '/') {
  const assets = readdirSync(join(dist, 'assets'))
  const entry = assets.find((f) => f.startsWith('index-') && f.endsWith('.js'))
  check(Boolean(entry), 'assets 找不到進入點')
  if (entry) {
    const code = readFileSync(join(dist, 'assets', entry), 'utf8')
    check(!code.includes('"/assets/'), '進入點含有未帶 base 的 /assets/ 路徑')
  }
}

console.log(`BASE_PATH=${base} 子路徑檢查：${problems.length === 0 ? 'PASS' : 'FAIL'}`)
for (const problem of problems) console.error(`  - ${problem}`)
process.exit(problems.length === 0 ? 0 : 1)
