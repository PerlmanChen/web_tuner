## Why

目前所有控制項都堆在同一頁：手機直向時，弦清單掉到第一屏以外，拉琴時要一直捲動；模式、調弦、自訂調弦、參考音等不常用的功能也讓主畫面變得擠。這次把 App 重新整理成「選單 + 功能頁面」：主畫面只留下調音需要的東西，並替之後的節拍器、音階、和弦功能預留位置。

操作方式已用互動原型（`prototypes/drawer-menu/`）實際試過並定案。

## What Changes

- **導覽選單**：新增選單，項目依序為調音、節拍器、音階、和弦、設定。選單項目右側不顯示 ›。
  - 小螢幕（< 900 px）：左上角 ☰ 開啟全頁選單，目前使用的功能有 highlight；選了項目後選單關閉，畫面切換到該功能，每一頁左上角都有 ☰。
  - 桌機（≥ 900 px）：左側固定顯示 side menu，點選後右側內容區切換頁面；side menu 可收合成只剩圖示，收合狀態會記住。
- **「即將推出」項目**：節拍器、音階、和弦先放在選單中，點進去只顯示「即將推出」。節拍器的實際功能另開 change（`add-metronome`），不在這次範圍。
- **設定頁面**：集中樂器、參考音高與語言。語言切換從 header 移到設定頁面。
- **主畫面**：只保留讀數、樂器摘要（點選後開啟設定）、弦清單與開始鍵。
- **預設樂器**：由吉他改為小提琴。
- **BREAKING** 移除半音階模式：只保留樂器模式，偵測結果一律與目前樂器的弦比對。
- **BREAKING** 移除替代調弦：每種樂器只保留標準調弦（吉他的 Drop D、DADGAD、Open G、降半音，以及烏克麗麗的上低音都移除），調弦選單一併拿掉。
- **BREAKING** 移除自訂調弦：包含建立、編輯、重新命名、刪除與複製。
- **BREAKING** 移除參考音（音叉式音調）；參考音高設定保留，只影響偵測。

## Capabilities

### New Capabilities

- `navigation`：選單項目與順序、小螢幕全頁選單、桌機 side menu 與收合、目前功能的 highlight、「即將推出」頁面、設定頁面的內容，以及選單的鍵盤與焦點行為。

### Modified Capabilities

- `tuner-ui`：「調音模式」只剩樂器模式；「響應式版面」新增手機直向第一屏的要求，平板橫向納入 side menu；「無障礙基本要求」的鍵盤操作改為涵蓋選單，不再有模式與調弦控制項。
- `instrument-tunings`：「內建樂器與調弦」只留標準調弦，預設樂器改為小提琴；移除「自訂調弦」與「自訂調弦管理」；「持久化」不再儲存自訂調弦與調弦選擇，並需相容舊版儲存的資料。
- `pitch-detection`：「偵測範圍隨調弦調整」不再涵蓋自訂低音調弦；移除「參考音播放時暫停」。
- `reference-tone`：移除「音叉式音調」「無爆音的開始與停止」「由使用者手勢播放音調」；「參考音高設定」只套用到偵測。
- `i18n`：「完整翻譯」不再提及調弦名稱與自訂調弦名稱。

## Impact

- **程式碼**：
  - 新增導覽元件（選單、side menu、功能頁面）
  - `TunerScreen` 拆分為功能頁面
  - 刪除 `ModeSwitch`、`TuningPicker`、`TuningManager`、`CustomTuningEditor`、`ReferenceTonePanel`、`useTone`、`audio/tone.ts`、`data/customTunings.ts` 及其測試
  - 調整 `data/instruments.ts`、`data/storage.ts`、`dsp/pipeline.ts`、`audio/detectionRange.ts`
  - 語系檔刪除不再使用的 key，新增選單與頁面的 key
- **儲存資料**：`tuner:v1` 既有資料中的自訂調弦與非標準調弦選擇會被忽略並退回標準調弦；參考音高與語言照常讀取。不提升 schema 版本，因為舊資料仍可讀取，不需要遷移。
- **測試**：
  - 與移除功能相關的單元、e2e 測試與 Scenario 對照要一併刪除或改寫
  - 新增導覽的 Playwright 案例（小螢幕、桌機、收合、鍵盤與焦點）
  - 實測回歸（小提琴撥奏、弓奏）都是樂器模式、標準調弦，預期不受影響，且必須維持 PASS
- **UI framework**：整個 UI 改用 shadcn/ui + Tailwind CSS v4，既有 `styles.css` 改寫成 Tailwind。shadcn 元件原始碼（MIT）直接從 shadcn registry 取得後放進 `src/components/ui/`，不執行 shadcn CLI。
- **相依套件**（使用者已核准）：
  - `tailwindcss`、`@tailwindcss/vite`（dev）
  - `@radix-ui/react-dialog`、`@radix-ui/react-tooltip`、`@radix-ui/react-select`、`@radix-ui/react-slot`，以及元件實際需要的其他個別 `@radix-ui/react-*`；不使用 `radix-ui` 整合套件
  - `class-variance-authority`、`clsx`、`tailwind-merge`、`lucide-react`
  - 不使用 `tw-animate-css`（維護者所在地無法確認）
  - 每次相依變更都跑 `pnpm run sbom:verify` 並回報 transitive 檢查結果
- **交付風險**：
  - 移除功能屬於破壞性變更，已安裝 PWA 的使用者更新後會直接失去半音階、替代調弦、自訂調弦與參考音。
  - 桌機 side menu 的收合狀態、小螢幕的焦點管理在 iOS Safari 與已安裝的 PWA 上需要實機確認。
  - 既有約 580 行的 `styles.css` 全部改寫，Tailwind preflight 會改變預設樣式，既有 e2e 與截圖都要重新確認。
  - 複製進來的 shadcn 元件程式碼計入 coverage，不能加 exclude，未使用的部分必須裁掉。
