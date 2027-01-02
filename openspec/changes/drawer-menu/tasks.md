## 1. Scenario 對照工具

- [x] 1.1 `readScenarios()` 合併主規格與進行中 change 的 delta（ADDED／MODIFIED／REMOVED／RENAMED，排除 `archive/`），以 markdown fixture 測四種操作；`Coverage` 新增 `pending`，`coverage.test.ts` 只允許 change delta 的 Scenario 使用，`report:scenarios` 把 `pending` 視為未驗證；capability 集合加入 `navigation`；`mapping.ts` 刪除 REMOVED 的 Scenario，新增與被修改的 Scenario 標成 `pending`

## 2. 移除功能

- [x] 2.1 移除參考音：刪除 `ReferenceTonePanel`、`useTone`、`audio/tone.ts`、偵測暫停路徑與 `App` 的 `toneDeps`，刪除對應單元測試與 `e2e/referenceTone.spec.ts`、語系 key 與 mapping；參考音高控制暫留在現有畫面，4.1 再移到設定頁面；補「參考音高設定」Scenario 的測試（含 Violin A 弦目標頻率 432 Hz）
- [x] 2.2 移除自訂調弦：刪除 `CustomTuningEditor`、`TuningManager`、`data/customTunings.ts` 與 `e2e/customTuning.spec.ts`、對應測試與語系 key；`parseStored` 忽略 `customTunings`、寫入時輸出 `customTunings: []`；補「舊版資料的自訂調弦」「自訂低音調弦」的測試
- [x] 2.3 移除替代調弦與調弦選單：`INSTRUMENTS` 每種樂器只留標準調弦，刪除 `TuningPicker` 與 `tuning.*` 語系 key（含降記號標籤邏輯）；`Settings` 改為以 `instrumentId` 為主，寫入時輸出標準調弦的 `selection`；補「吉他調弦」「舊版資料的替代調弦」「重新載入（Cello）」的單元與 e2e 測試
- [x] 2.4 移除半音階模式：刪除 `ModeSwitch`、`PipelineConfig.tuning` 的 `null` 分支與 `CHROMATIC_RANGE`；補「半音階（Violin 330 Hz → D4）」「大提琴 C 弦」「切換樂器後套用新範圍」的測試；確認實測回歸（`field.required`、`field.pizzicato`、`field.bowed`）全數 PASS 且結果不變
- [x] 2.5 預設樂器改為小提琴：`DEFAULT_INSTRUMENT_ID = 'violin'`，依賴預設吉他的單元與 e2e 測試改為明確選擇樂器；補「預設樂器」測試

## 3. UI framework

- [x] 3.1 安裝 `tailwindcss`、`@tailwindcss/vite`、`clsx`、`tailwind-merge`；Vite 加入 Tailwind plugin，`tsconfig` 與 Vite 設定 `@/` alias，新增 `src/lib/utils.ts` 的 `cn()`（附單元測試），在 CSS 以 `@theme` 把現有配色對應到 shadcn token 與 `--in-tune`／`--off-tune`；既有 e2e 全數通過並截圖比對外觀；`pnpm run sbom:verify` 並回報 SBOM China-origin check
- [x] 3.2 從 shadcn registry（new-york-v4）取得 `button`、`input`、`tooltip`、`dialog`、`sidebar` 原始碼放進 `src/components/ui/`：檔頭註明來源 URL 與日期、import 改為個別 `@radix-ui/react-*`、移除 `tw-animate-css` 類別與 cookie／快捷鍵邏輯、裁掉未使用的 export 與 variant、`*-variants.ts` 拆檔；安裝對應的 `@radix-ui/react-*`、`class-variance-authority`、`lucide-react`；附單元測試；`pnpm run sbom:verify` 並回報 SBOM China-origin check
- [x] 3.3 既有 UI 改用 Tailwind 與 shadcn：`Readout`、`Gauge`（顏色與粗細改用 token）、`StringList`（維持 `role="group"` 內的 button，保留 `aria-pressed` 與 `aria-current`）、`RefPitchControl`（`Input`、`Button`）、`LanguageSwitch`（維持原生 `<select>`）、`UpdateNotice`、開始鍵；刪除 `styles.css` 中對應的規則；準確回饋的綠色／紅色與加粗指針維持不變；Playwright 截圖，並量測 360 × 640 下讀數、弦清單與開始鍵仍在第一屏、觸控目標至少 44 px

## 4. 導覽

- [x] 4.1 頁面拆分與小螢幕全頁選單：新增 `AppShell`（route、menuOpen、`useMediaQuery('(min-width: 900px)')`）、`NavItems`（lucide 圖示、無 ›、`aria-current` 加外框）、`MenuDialog`（Radix `Dialog` 全螢幕、關閉按鈕、`onOpenAutoFocus` 聚焦目前功能、`onCloseAutoFocus` 於換頁時改聚焦標題）、`TunerPage`、`SettingsPage`（樂器原生 `<select>`、參考音高、語言）、`ComingSoonPage`，刪除 `TunerScreen`；Esc、Tab 循環、焦點還給 ☰、離開調音頁面停止聆聽；語系 key 兩份都加；單元測試與 Playwright（360 × 640）案例含截圖
- [x] 4.2 桌機 side menu：≥ 900 px 以 shadcn `Sidebar` 顯示 260 px side menu，不顯示 ☰、不設 `role="dialog"`，跨越斷點時關閉全頁選單；`isActive` 加左側 3 px 指示條；Playwright（1280 × 800、1024 × 768、斷點變化）案例含截圖
- [x] 4.3 Side menu 收合：`collapsible="icon"`、72 px、受控 `open` 與收合按鈕的 `aria-expanded`、文字 `sr-only`、收合時啟用 `Tooltip`，`navCollapsed` 存入 `tuner:v1`；storage 單元測試與 Playwright（收合、展開、hover 出現 `role="tooltip"`、重新載入）案例含截圖
- [x] 4.4 響應式與無障礙：「手機直向第一屏」（360 × 640）、「平板橫向」含 side menu、「鍵盤」涵蓋 side menu 與設定頁面控制項的 Playwright 案例含截圖；更新既有 `responsive*.spec.ts`、`shell.spec.ts`、`instrumentMode.spec.ts`、`language.spec.ts`、`wakeLock.spec.ts` 的頁面操作

## 5. 驗證

- [ ] 5.1 `mapping.ts` 不再有 `pending`；執行 `pnpm test:all`，撰寫 `test-reports/YYYY-MM-DD_HHMM_drawer-menu.md`（中文案例名稱、截圖嵌在案例同一列），逐一對照各 Scenario 的通過狀態，並列出實測回歸結果
- [ ] 5.2 執行 `openspec validate drawer-menu --strict` 與完整 lint / typecheck / test；產生 SBOM 並跑 `pnpm run sbom:verify`，回報新增相依（含 transitive）的 SBOM China-origin check；比對 `openspec show drawer-menu --json --deltas-only` 與 Scenario 讀取器的 requirement 清單；確認 coverage（整體至少 80%、diff 至少 85%）

## 6. 實機測試

- [ ] 6.1 iOS Safari 與 iOS 已安裝 PWA：全頁選單開關、背景不可操作、焦點、設定頁面變更樂器與參考音高、從舊版 PWA 更新後讀取既有資料、Tailwind 版面在 safe area 下正常
- [ ] 6.2 Android Chrome 與桌機 Chrome／Firefox：全頁選單、side menu 收合與重新載入後維持、離開調音頁面後麥克風指示燈熄滅
