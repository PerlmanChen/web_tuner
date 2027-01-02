# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 專案

純 client 端的樂器調音器（React + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui）：無後端、無 router，目標是以可離線的 PWA 部署到 GitHub Pages 子路徑。

行為定義在 `openspec/specs/<capability>/spec.md`（deployment、i18n、instrument-tunings、navigation、pitch-detection、pwa、reference-tone、tuner-ui）。架構決策與取捨在 archive 的 `design.md`：第一版在 `2027-01-01-add-instrument-tuner/`，導覽重新設計與 Tailwind／shadcn 的導入在 `2027-01-02-drawer-menu/`。新的變更走 OpenSpec 流程：在 `openspec/changes/<change-id>/` 寫 delta，進行中的變更看它的 `tasks.md`。

## 指令

需要 Node 22+、pnpm。

```bash
pnpm dev
pnpm build            # 先 typecheck 再 vite build
pnpm lint
pnpm typecheck
pnpm test             # vitest run（非 watch）
pnpm test:coverage

pnpm test:e2e         # Playwright，對 dev server
pnpm test:pwa         # Playwright，對 build 後的 vite preview
pnpm test:all         # 全部 + Scenario 對照報告（有失敗、未執行或實測回歸失敗即 exit 1）
pnpm run sbom:verify  # 相依變更後必跑

pnpm exec vitest run src/dsp/note.test.ts        # 單一檔案
pnpm exec vitest run src/dsp/note.test.ts -t "名稱"  # 單一案例
```

本機已有 dev server 佔用 5173 時，e2e 與 pre-commit 要加 `E2E_BASE_URL=http://localhost:5173`（Vite 不允許同專案開第二個 dev process）。

`BASE_PATH=/<repo>/ pnpm build` 設定 Vite `base`。PWA manifest 的 `scope` / `start_url` 也必須取自同一個變數，不要另外寫死路徑。

## 架構

四層，重點是 DSP 與資料邏輯不碰瀏覽器音訊 API，不用麥克風就能測：

- `src/dsp/`：純邏輯，不 import React 或 Web Audio
- `src/data/`：樂器、調弦、持久化、i18n 語系檔；可依賴 `dsp/note`
- `src/audio/`：Web Audio adapter（麥克風、analyser 迴圈），測試時 mock
- `src/ui/`：React 元件與 hooks；`ui/nav/` 是選單與路由、`ui/pages/` 是各功能頁面
- `src/components/ui/`：從 shadcn registry 取得並裁剪過的元件；`src/lib/utils.ts` 的 `cn()` 合併 class
- `src/pwa/`：service worker 更新流程（`virtual:pwa-register` 動態載入，測試時注入假的 `UpdateApi`）
- `scripts/`：CI 工具（SBOM 檢查、子路徑驗證、Scenario 對照報告），以 Node 原生 TS 執行，import 要寫 `.ts` 副檔名

每個 frame 的資料流：

```
Float32 frame → detect() → createSmoother → createStringTracker（選弦）
                                          → 與目標弦的 cents 差 → createInTuneTracker
```

以上串接在 `dsp/pipeline.ts` 的 `createPipeline()`；`ui/useTuner.ts` 負責麥克風與 frame 迴圈。

- `detect(frame, sampleRate, range)` 是刻意固定的介面：之後改用 YIN 或 AudioWorklet 都不應影響上下游。
- 有狀態的部分一律是 `createX()` factory，回傳 `{ push, reset }`，每個 frame 呼叫一次 `push`。沒偵測到音高時傳 `null`，各 tracker 反應不同：smoother 和 in-tune 會清除狀態，string tracker 保留目前目標。
- 時間由呼叫端傳入 frame timestamp，不在 `dsp/` 內呼叫 `Date.now()`。
- 門檻與平滑係數是各模組頂端的具名 export 常數，不要在別處寫死數值。準確判定有遲滯：`IN_TUNE_ENTER_CENTS = 5`、`IN_TUNE_EXIT_CENTS = 8`、`IN_TUNE_HOLD_MS = 500`。
- 準確狀態只用顏色（綠／紅）與指針粗細表示，畫面上沒有「準確」文字，但 live region 仍會讀出。
- 只有樂器模式：`PipelineConfig.tuning` 必填，偵測範圍一律由目前樂器的弦推導。

### 導覽與樣式

- 目前功能放在 `AppShell` 的記憶體 state，不進 URL；重新載入回到調音頁面。只掛載目前的頁面，所以離開調音頁面時 `useTuner` 與 `useWakeLock` 的 cleanup 會自然停止聆聽。
- 斷點 900 px（`useMediaQuery(WIDE_QUERY)`）：窄螢幕用全螢幕的 Radix `Dialog`，桌機用 shadcn `Sidebar`（260 px，可收合成 72 px）。`SidebarProvider` 一直存在、只切換 side menu 是否渲染，跨越斷點時頁面不會重新掛載、聆聽不中斷。
- shadcn 元件的原始碼放在 `src/components/ui/`，檔頭註明來源 URL 與取得日期。import 用個別的 `@radix-ui/react-*`，不要用 `radix-ui` 整合套件；未使用的 export 與 variant 要裁掉（這些檔案計入 coverage，且不得新增 exclude）。
- 樂器／語言選單維持原生 `<select>`、弦清單維持 `role="group"` 內的 button：`ToggleGroup` 會變成 `radiogroup` 而失去 `aria-pressed`（手動指定）與 `aria-current`（正在量測）的區別，`Select` 會讓手機失去原生 picker。
- 配色由 `src/ui/styles.css` 的 `:root` 定義，`@theme inline` 只是對應成 shadcn 的 token 名稱；版面斷點用自訂 variant `wide`（兩欄）與 `short`（矮螢幕）。
- jsdom 會依預設視窗寬度回答 `matchMedia`，所以測試用 `src/test/viewport.ts` 的可控版本（預設 360 px），桌機案例呼叫 `setViewportWidth`。

## 測試慣例

- 測試案例名稱用繁體中文；每個 spec Scenario 都要登記在 `scripts/scenario-coverage/mapping.ts`，標題必須與測試一字不差。
- 影響畫面的變更要有 Playwright 案例，用 `e2e/fixtures.ts` 的 `fakeMic` 控制輸入音高，`shot()` 截圖會嵌進報告。
- 實測回歸是必要測試：`src/test/fixtures/field/` 的資料以 `MANIFEST.json` 的 SHA-256 鎖定，`src/dsp/field.required.test.ts` 會擋下修改、刪除、未登記與 skip。實測測試失敗時不可放寬門檻、改資料或跳過；調整偵測相關常數必須以實測回歸為依據。
- Coverage：整體 line 80% 以上、diff 85% 以上，不可新增 coverage exclude。

## 資料慣例

- 弦以 MIDI 編號儲存，依演奏順序排列（烏克麗麗 G4 在最前，不是依音高排序）。音名與頻率都是推導值，頻率取決於可調的 `refA4`，不要存 Hz。
- 每個樂器只有一種調弦（`instrument.tuning`，`standardTuning()` 回傳它），id 固定為 `<instrumentId>.standard`。
- 音名不進語系檔。
- 設定存在單一 localStorage key `tuner:v1`，帶 schema version。讀到損毀資料時退回預設值，但在使用者明確存檔前不可覆寫原資料；localStorage 不可用時改用記憶體。
- `tuner:v1` 的儲存格式要向下相容：寫入時仍輸出空的 `customTunings` 與 `selection.tuningId`，讓 service worker 尚未更新的舊版 App 不會把新資料當成損毀。讀取時忽略自訂調弦、非標準調弦退回標準調弦，缺少的欄位（例如 `navCollapsed`）視為預設值，不要因此判定整份資料損毀。

## 相依套件

- 盡量不加：音高偵測與 i18n 都是刻意自行實作。
- 已核准的中國來源檢查例外只有 `vite`、`vite-plugin-pwa`、`vitest`、`@vitejs/plugin-react`、`@vitest/coverage-v8`（原因見 archive 中的 `proposal.md`）。其他套件照常檢查，例外清單在 `scripts/sbom/blocklist.ts`。
