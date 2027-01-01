# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 專案

純 client 端的樂器調音器（React + TypeScript + Vite）：無後端、無 router，目標是以可離線的 PWA 部署到 GitHub Pages 子路徑。

行為定義在 `openspec/specs/<capability>/spec.md`（deployment、i18n、instrument-tunings、pitch-detection、pwa、reference-tone、tuner-ui）。第一版的架構決策與取捨在 `openspec/changes/archive/2027-01-01-add-instrument-tuner/design.md`。新的變更走 OpenSpec 流程：在 `openspec/changes/<change-id>/` 寫 delta，進行中的變更看它的 `tasks.md`。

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
- `src/audio/`：Web Audio adapter（麥克風、analyser 迴圈、參考音），測試時 mock
- `src/ui/`：React 元件與 hooks
- `src/pwa/`：service worker 更新流程（`virtual:pwa-register` 動態載入，測試時注入假的 `UpdateApi`）
- `scripts/`：CI 工具（SBOM 檢查、子路徑驗證、Scenario 對照報告），以 Node 原生 TS 執行，import 要寫 `.ts` 副檔名

每個 frame 的資料流：

```
Float32 frame → detect() → createSmoother → createStringTracker（樂器模式選弦）
                                          → 與目標音的 cents 差 → createInTuneTracker
```

以上串接在 `dsp/pipeline.ts` 的 `createPipeline()`；`ui/useTuner.ts` 負責麥克風與 frame 迴圈。

- `detect(frame, sampleRate, range)` 是刻意固定的介面：之後改用 YIN 或 AudioWorklet 都不應影響上下游。
- 有狀態的部分一律是 `createX()` factory，回傳 `{ push, reset }`，每個 frame 呼叫一次 `push`。沒偵測到音高時傳 `null`，各 tracker 反應不同：smoother 和 in-tune 會清除狀態，string tracker 保留目前目標。
- 時間由呼叫端傳入 frame timestamp，不在 `dsp/` 內呼叫 `Date.now()`。
- 門檻與平滑係數是各模組頂端的具名 export 常數，不要在別處寫死數值。準確判定有遲滯：`IN_TUNE_ENTER_CENTS = 5`、`IN_TUNE_EXIT_CENTS = 8`、`IN_TUNE_HOLD_MS = 500`。
- 準確狀態只用顏色（綠／紅）與指針粗細表示，畫面上沒有「準確」文字，但 live region 仍會讀出。

## 測試慣例

- 測試案例名稱用繁體中文；每個 spec Scenario 都要登記在 `scripts/scenario-coverage/mapping.ts`，標題必須與測試一字不差。
- 影響畫面的變更要有 Playwright 案例，用 `e2e/fixtures.ts` 的 `fakeMic` 控制輸入音高，`shot()` 截圖會嵌進報告。
- 實測回歸是必要測試：`src/test/fixtures/field/` 的資料以 `MANIFEST.json` 的 SHA-256 鎖定，`src/dsp/field.required.test.ts` 會擋下修改、刪除、未登記與 skip。實測測試失敗時不可放寬門檻、改資料或跳過；調整偵測相關常數必須以實測回歸為依據。
- Coverage：整體 line 80% 以上、diff 85% 以上，不可新增 coverage exclude。

## 資料慣例

- 弦以 MIDI 編號儲存，依演奏順序排列（烏克麗麗 G4 在最前，不是依音高排序）。音名與頻率都是推導值，頻率取決於可調的 `refA4`，不要存 Hz。
- 每個樂器的 `tunings[0]` 必須是標準調弦，`standardTuning()` 依賴這點。
- 內建調弦用 `nameKey`（i18n key），自訂調弦用使用者輸入的 `name`（不翻譯）。音名不進語系檔。
- 設定存在單一 localStorage key `tuner:v1`，帶 schema version。讀到損毀資料時退回預設值，但在使用者明確存檔前不可覆寫原資料；localStorage 不可用時改用記憶體。

## 相依套件

- 盡量不加：音高偵測與 i18n 都是刻意自行實作。
- 已核准的中國來源檢查例外只有 `vite`、`vite-plugin-pwa`、`vitest`、`@vitejs/plugin-react`、`@vitest/coverage-v8`（原因見 archive 中的 `proposal.md`）。其他套件照常檢查，例外清單在 `scripts/sbom/blocklist.ts`。
