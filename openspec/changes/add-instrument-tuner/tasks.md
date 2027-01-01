## 1. 專案設定
- [x] 1.1 以 pnpm 建立 Vite + React + TypeScript（strict）骨架；加入 eslint、Vitest、React Testing Library、coverage
- [x] 1.2 新增 `.gitignore`、由 `BASE_PATH` 驅動的 Vite `base`，以及 `pnpm lint` / `typecheck` / `test` scripts
- [x] 1.3 產生 SBOM、執行中國來源檢查並記錄結果（SBOM China-origin check: PASS / FAIL）

## 2. DSP 核心（`src/dsp`）
- [x] 2.1 實作 `hzToNote` / `noteToHz`，含參考音高與 cents 計算，並附測試
- [x] 2.2 實作 MPM 音高偵測器，含範圍限制、靜音與 clarity 門檻，並以合成訊號測試（sine、sawtooth、弱基頻、noise、C2）
- [x] 2.3 實作平滑處理（median + EMA），並附測試
- [x] 2.4 實作含 hysteresis 的最近弦選擇，並附測試
- [x] 2.5 實作以 frame timestamp 驅動的準確追蹤器（±5 cents、500 ms），並附測試
- [x] 2.6 準確追蹤器改為遲滯（進入 ±5、離開 ±8）；準確狀態改以綠色與加粗指針呈現、非準確為紅色，移除畫面上的準確文字（live 文字保留），並附測試

## 3. 資料與儲存（`src/data`）
- [x] 3.1 定義樂器與內建調弦（小提琴、中提琴、大提琴、吉他、烏克麗麗），並以測試驗證推導出的標籤與頻率
- [x] 3.2 實作有版本的 localStorage store，含驗證、資料損毀時的 fallback 與記憶體 fallback，並附測試
- [x] 3.3 實作自訂調弦的建立／重新命名／刪除／從內建複製邏輯與音高範圍驗證，並附測試

## 4. 音訊 adapter（`src/audio`）
- [x] 4.1 實作麥克風擷取（以手勢啟動 AudioContext、關閉音訊處理 constraints、權限與裝置錯誤處理）與 analyser frame 迴圈
- [x] 4.2 實作由目前調弦推導的偵測範圍
- [x] 4.3 實作含 gain ramp 的參考音產生器與偵測暫停

## 5. i18n（`src/data/i18n`）
- [x] 5.1 實作 `t()`、provider、英文 fallback、語言偵測（zh-TW/HK/Hant 對應 zh-Hant）、持久化與 `<html lang>` 同步
- [x] 5.2 新增 `en` 與 `zh-Hant` 語系檔與 key 對等測試

## 6. UI
- [x] 6.1 App shell、Start/Stop 流程、權限與錯誤狀態
- [x] 6.2 儀表、音名顯示、Hz 顯示、方向提示、準確狀態與 live 文字區
- [x] 6.3 模式切換（Chromatic / Instrument）、樂器與調弦選單、含自動／手動目標的弦清單
- [x] 6.4 自訂調弦編輯器 UI
- [x] 6.5 參考音面板與參考音高設定
- [x] 6.6 語言切換
- [x] 6.7 響應式版面（手機、平板、桌機；直向與橫向）、觸控目標、鍵盤操作支援
- [x] 6.8 聆聽期間的 wake lock，不支援時有 fallback

## 7. PWA
- [x] 7.1 設定 `vite-plugin-pwa`（prompt 更新）、manifest、圖示（192、512、maskable）
- [x] 7.2 實作「有可用更新」提示
- [x] 7.3 在 build 後的 preview 驗證離線重新載入與可安裝性

## 8. 部署
- [x] 8.1 新增 GitHub Actions workflow：install、lint、typecheck、含 coverage 的 test、SBOM 檢查、build、部署到 Pages
- [x] 8.2 新增含黑名單與 Vite 生態系允許清單的 SBOM 檢查腳本，並附測試
- [x] 8.3 以類 Pages 的 base 驗證子路徑 build（資產、manifest scope、service worker）

## 9. 驗證
- [x] 9.1 將每個 spec Scenario 對應到測試，並撰寫 `test-reports/YYYY-MM-DD_HHMM_add-instrument-tuner.md`
- [x] 9.2 桌機 Chrome 實機測試：以小提琴撥奏與弓奏驗證偵測、平滑與遲滯常數，並將實測資料列入回歸測試
- [x] 9.4 其他平台實機測試：iOS Safari、iOS 已安裝 PWA、Android Chrome、桌機 Firefox
- [x] 9.3 執行 `openspec validate add-instrument-tuner` 與完整 lint / typecheck / test，確認 coverage（整體至少 80%、diff 至少 85%）
