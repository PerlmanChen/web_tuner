## Why
樂手需要一款免費、可在桌機、平板與手機的任何瀏覽器執行、可離線使用，並支援常見樂器與替代調弦的調音器。本 repo 目前沒有這類專案（greenfield）。

## What Changes
- 新增純 client 端渲染的 React + TypeScript 單頁應用程式（無後端、無 SSR），以 Vite 建置，可安裝為 PWA。
- 麥克風音高偵測（自行實作 YIN 或 MPM），顯示音名與 cents 偏差。
- 內建樂器：小提琴、中提琴、大提琴、吉他、烏克麗麗，各自附標準調弦。吉他另有 Drop D、DADGAD、Open G、降半音；烏克麗麗另有 Baritone。
- 提供半音階（Chromatic）模式與樂器模式；樂器模式可自動偵測最近的弦，也可手動選弦。
- 使用者自訂調弦（逐弦指定音高），存於 localStorage。
- 音叉式參考音：可播放任意音，與所選樂器無關；參考音高可調（A4 415-466 Hz）。
- 準確回饋：偏差在 ±5 cents 內並維持 500 ms 後以綠色與加粗指針顯示，超過 ±8 cents 才改回紅色（遲滯）；畫面上不顯示準確文字。
- i18n：英文（預設）與繁體中文。
- 透過 GitHub Actions 部署到 GitHub Pages。

## Capabilities

### New Capabilities
- `pitch-detection`：麥克風擷取、音高偵測、頻率轉音名／cents、平滑處理。
- `instrument-tunings`：內建樂器與調弦、自訂調弦、持久化。
- `tuner-ui`：調音畫面、半音階／樂器模式、選弦、準確回饋、響應式版面。
- `reference-tone`：音叉式音調產生器與可調參考音高。
- `pwa`：Web app manifest、service worker、離線使用、更新提示。
- `i18n`：英文與繁體中文在地化、語言偵測與切換。
- `deployment`：GitHub Pages 建置與部署流程，含正確的 base path。

### Modified Capabilities
<!-- 無：目前沒有既有 spec -->

## Impact
- 新增程式碼：`src/` 下整個應用程式、Vite／TypeScript／Vitest 設定、`public/` PWA 資產、`.github/workflows/`。
- 相依套件：react、react-dom、vite、vite-plugin-pwa、vitest；i18n 做法於 design 決定。
- **供應鏈例外（使用者已核准）：** Vite 生態系（vite、vite-plugin-pwa、vitest，以及後來追加核准的 `@vitejs/plugin-react`、`@vitest/coverage-v8`）雖無法確認維護者來源，仍予接受。其他任何相依套件仍須通過中國來源檢查，且每次相依變更都要回報「SBOM China-origin check: PASS / FAIL」。
- 執行環境限制：需要 HTTPS 與使用者手勢才能啟動麥克風（iOS Safari）。iOS standalone PWA 的實機測試是已知的交付風險。
- Repo 備註：repo 目前沒有 commit；branch 能 rebase 或 merge 之前，需先在 `master` 建立 baseline commit。
