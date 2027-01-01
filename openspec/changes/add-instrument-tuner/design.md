## Context
Greenfield repo，沒有既有程式碼或 spec。純 client 應用程式，靜態託管於 GitHub Pages（HTTPS、子路徑、無 rewrite）。動機與已核准的 Vite 生態系供應鏈例外見 proposal.md。假設 Node 22+、pnpm、TypeScript strict。

## Goals / Non-Goals
**Goals:**
- 音訊／DSP 邏輯維持純函式，不需麥克風即可測試，讓單元測試撐起 coverage。
- 相依套件最少化（供應鏈規則、小團隊好維護）。
- 支援 iOS Safari、Android Chrome、桌機 Chrome／Firefox／Safari。

**Non-Goals:**
- 複音偵測、和弦調音、strobe 調音器。
- 帳號、同步、以 URL 分享調弦。
- 貝斯與曼陀林預設、自訂調弦的弦數編輯。
- 任何伺服器端功能。

## Decisions
**分層。** 分成三層加資料層，讓 DSP 與狀態不依賴瀏覽器音訊堆疊即可測試：
```
src/dsp/      純函式：音高偵測器、hzToNote、centsBetween、平滑、nearestString
src/audio/    Web Audio adapter：麥克風擷取、analyser 迴圈、音調產生器
src/ui/       React 元件與 hooks；狀態放 React（useReducer/context）
src/data/     樂器、調弦、storage（有版本）、i18n 語系檔
```

**音高演算法：自行實作 McLeod Pitch Method（MPM）**，處理 2048 個樣本的 Float32 frame。
- 替代方案：YIN（準確度相近，但門檻需依訊號調整）、純自相關（提琴類泛音會造成八度錯誤）、FFT 峰值（解析度太粗）、npm `pitchy`（MPM，但要新增相依並做來源檢查）。
- 理由：約 100 行、零相依、可用合成訊號做確定性測試。最低目標音是大提琴 C2（65.4 Hz，44.1 kHz 下週期約 674 樣本），2048 樣本約涵蓋 3 個週期。低於 C2 的自訂調弦會動態把 frame 加大到 4096。
- 備案：若 MPM 通不過弱基頻測試案例，在同一個 `detect(frame, sampleRate, range)` 介面後改用 YIN。

**擷取迴圈：在 `requestAnimationFrame` 中輪詢 `AnalyserNode.getFloatTimeDomainData`。**
- 替代方案：AudioWorklet（不佔主執行緒、較穩定）。暫不採用，因為會增加 worklet 打包與 GitHub Pages 路徑處理；偵測器介面以 frame 為單位，之後改用 worklet 不影響 DSP 或 UI。
- getUserMedia 的 `echoCancellation`、`noiseSuppression`、`autoGainControl` 皆設為 false。
- AudioContext 在 Start 按鈕的 click handler 內建立並 resume。

**平滑。** 先取最近 5 個頻率估計值的中位數，再對 cents 做 EMA。以 RMS 判定靜音門檻；MPM clarity 低於 0.9 視為無音高。這些數值是起始值，之後要用真實樂器調整。

**最近弦與 hysteresis。** 距離為 `|1200*log2(f/fString)|`。新目標必須連續 3 個 frame 都是最近的，且比目前目標近至少 15 cents，才會取代目前目標。常數皆具名並有單元測試。

**準確判定。** 進入與離開用不同門檻（遲滯）：`IN_TUNE_ENTER_CENTS = 5`、`IN_TUNE_EXIT_CENTS = 8`、`IN_TUNE_HOLD_MS = 500`，放在同一個模組。單一門檻時，實際音高在 ±5 附近抖動會讓準確狀態反覆閃爍。時間取自 frame timestamp 而非 `Date.now`，讓測試具確定性。

**準確的呈現。** 以顏色表示：準確時音名與指針為綠色且指針加粗，其他有音高的時候為紅色，無音高時為灰色。畫面上不顯示「準確」文字，減少視覺干擾；加粗指針讓紅綠色盲也能分辨。螢幕閱讀器的 live 文字仍讀出「準確」。方向提示（↑ 調高／↓ 調低）保留，門檻沿用進入門檻 ±5，準確狀態期間不顯示方向提示。儀表綠色區間對齊進入門檻 ±5。

**調弦資料模型。**
```ts
type Tuning = { id: string; nameKey?: string; name?: string; strings: number[] /* MIDI note numbers, playing order */; builtIn: boolean }
type Instrument = { id: string; nameKey: string; tunings: Tuning[] }
```
弦的標籤由 MIDI 編號推導。頻率：`f = refA4 * 2^((midi-69)/12)`。

**持久化。** 單一 localStorage key `tuner:v1`，內容為 `{ version, customTunings, selection, refA4, lang }`。以手寫驗證解析；資料無效時退回預設值，且在使用者存檔前不覆寫原資料。localStorage 拋出例外時改用記憶體 store。

**參考音。** OscillatorNode（sine）接 GainNode，以 20 ms 線性 ramp 淡入淡出。播放期間暫停偵測，避免喇叭回授。重複使用同一個共用 AudioContext。

**i18n：自行實作，約 40 行**（語系檔物件、`t(key, params)`、React context、英文 fallback、key 對等測試）。
- 替代方案：react-i18next / i18next。MVP 不採用：兩種語言、字串不多，不值得多一個相依，也省掉一次來源檢查。語言增加時再重新評估。音名不放在語系檔。

**PWA：`vite-plugin-pwa`**（已核准的例外），`registerType: 'prompt'`，使用者同意才套用更新。`base`、manifest 的 `scope` 與 `start_url` 都來自 CI 設定的單一 `BASE_PATH`（`/<repo>/`）。替代方案：手寫 service worker；不採用，因為 precache manifest 的產生正是該 plugin 的強項。

**部署。** GitHub Actions：`pnpm install --frozen-lockfile`、lint、typecheck、含 coverage 的測試、SBOM 檢查、build、`actions/upload-pages-artifact`、`actions/deploy-pages`。SBOM 以 `syft`／`cdxgen` 產生；檢查腳本讀取 repo 內的黑名單檔，以及 `vite`、`vite-plugin-pwa`、`vitest`、`@vitejs/plugin-react`、`@vitest/coverage-v8` 的明確允許清單。沒有 client router，所以不需要 404 fallback。

**UI。** 以 SVG 指針儀表，靠 viewBox 縮放；CSS grid 版面在手機與平板／桌機間重排。方向除了顏色，也以文字與箭頭表示。有 Wake Lock API 時使用。

**測試。** Vitest 搭配合成訊號（sine、sawtooth、弱基頻泛音混合、noise）測 DSP；React Testing Library 測 UI；adapter 中的 Web Audio 以 mock 取代。每個 spec Scenario 至少對應一個測試。Coverage 目標依 repo 規則：整體至少 80%，diff 至少 85%。

## Risks / Trade-offs
- [MPM 誤判弓弦樂弱基頻音] → 弱基頻測試案例；同介面下可改用 YIN；依調弦限制偵測範圍。
- [iOS standalone PWA 麥克風行為怪異] → 發佈前安排實機測試任務；記錄已知問題。
- [主執行緒 rAF 輪詢在高負載下可能卡頓] → 每個 frame 的運算量要輕；保留升級到 AudioWorklet 的路徑。
- [GitHub Pages 上 service worker scope 設錯] → 單一 `BASE_PATH` 來源、CI 檢查 build 出的 manifest 是否一致、在真實的 project Pages URL 上測試。
- [使用者卡在舊版本] → 採 prompt 式更新提示；提示跨 session 都看得到。
- [Hysteresis 與平滑常數是猜的] → 常數集中管理，發佈前用真實樂器調整。
- [Vite 生態系例外] → 記錄於 proposal；CI 允許清單只列五個已核准套件，其他新套件仍會被檢查。
- [Repo 沒有 commit] → 執行 merge 步驟前，先在 `master` 建立 baseline commit。

## Migration Plan
新專案，無需遷移。部署時把 Pages 來源設為「GitHub Actions」。回滾：重新部署前一個 commit；使用者會透過更新提示取得較舊的 build。Storage key 帶版本號，供日後遷移使用。

## Open Questions
- 確切的圖示與視覺設計（可在 UI 任務中決定）。
- Repository 名稱（決定 Pages 子路徑）；由 CI 變數提供。
