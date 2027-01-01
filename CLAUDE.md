# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 專案

純 client 端的樂器調音器（React + TypeScript + Vite）：無後端、無 router，目標是以可離線的 PWA 部署到 GitHub Pages 子路徑。

規格在 `openspec/changes/add-instrument-tuner/`：`design.md` 是架構決策與取捨，`specs/*/spec.md` 是行為定義，`tasks.md` 是目前進度。動手前先看 `tasks.md`，design 提到的模組不一定已經存在。

## 指令

需要 Node 22+、pnpm。

```bash
pnpm dev
pnpm build            # 先 typecheck 再 vite build
pnpm lint
pnpm typecheck
pnpm test             # vitest run（非 watch）
pnpm test:coverage

pnpm exec vitest run src/dsp/note.test.ts        # 單一檔案
pnpm exec vitest run src/dsp/note.test.ts -t "名稱"  # 單一案例
```

`BASE_PATH=/<repo>/ pnpm build` 設定 Vite `base`。PWA manifest 的 `scope` / `start_url` 也必須取自同一個變數，不要另外寫死路徑。

## 架構

四層，重點是 DSP 與資料邏輯不碰瀏覽器音訊 API，不用麥克風就能測：

- `src/dsp/`：純邏輯，不 import React 或 Web Audio
- `src/data/`：樂器、調弦、持久化、i18n 語系檔；可依賴 `dsp/note`
- `src/audio/`：Web Audio adapter（麥克風、analyser 迴圈、參考音），測試時 mock
- `src/ui/`：React 元件與 hooks，狀態用 `useReducer` / context

每個 frame 的資料流：

```
Float32 frame → detect() → createSmoother → createStringTracker（樂器模式選弦）
                                          → 與目標音的 cents 差 → createInTuneTracker
```

- `detect(frame, sampleRate, range)` 是刻意固定的介面：之後改用 YIN 或 AudioWorklet 都不應影響上下游。
- 有狀態的部分一律是 `createX()` factory，回傳 `{ push, reset }`，每個 frame 呼叫一次 `push`。沒偵測到音高時傳 `null`，各 tracker 反應不同：smoother 和 in-tune 會清除狀態，string tracker 保留目前目標。
- 時間由呼叫端傳入 frame timestamp，不在 `dsp/` 內呼叫 `Date.now()`。
- 門檻與平滑係數是各模組頂端的具名 export 常數，之後要用真實樂器調校；不要在別處寫死數值。

## 資料慣例

- 弦以 MIDI 編號儲存，依演奏順序排列（烏克麗麗 G4 在最前，不是依音高排序）。音名與頻率都是推導值，頻率取決於可調的 `refA4`，不要存 Hz。
- 每個樂器的 `tunings[0]` 必須是標準調弦，`standardTuning()` 依賴這點。
- 內建調弦用 `nameKey`（i18n key），自訂調弦用使用者輸入的 `name`（不翻譯）。音名不進語系檔。
- 設定存在單一 localStorage key `tuner:v1`，帶 schema version。讀到損毀資料時退回預設值，但在使用者明確存檔前不可覆寫原資料；localStorage 不可用時改用記憶體。

## 相依套件

- 盡量不加：音高偵測與 i18n 都是刻意自行實作。
- 已核准的中國來源檢查例外只有 `vite`、`vite-plugin-pwa`、`vitest`、`@vitejs/plugin-react`、`@vitest/coverage-v8`（原因見 `proposal.md`）。其他套件照常檢查。
