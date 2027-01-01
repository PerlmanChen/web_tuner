## Context
動機與範圍見 proposal.md；行為以 `specs/` 為準。目前狀態：
- 整個 App 只有一個 `TunerScreen`，模式、調弦、自訂調弦、參考音、語言都在同一頁。沒有任何路由。
- `data/storage.ts` 的 `tuner:v1`（schema version 1）含 `customTunings`、`selection: { instrumentId, tuningId }`、`refA4`、`lang`。`parseStored` 只要 `customTunings` 有一筆不合法就把整份資料視為損毀。
- `dsp/pipeline.ts` 以 `tuning: Tuning | null` 區分樂器模式與半音階模式；`audio/detectionRange.ts` 在 `null` 時使用 `CHROMATIC_RANGE`。
- 實測回歸（`src/test/fieldReplay.ts`）固定以小提琴標準調弦、樂器模式、自動選弦重播，沒有用到半音階、參考音或自訂調弦。
- `scripts/scenario-coverage/` 只讀主規格（`openspec/specs`），`coverage.test.ts` 要求對照表的 key 與主規格完全一致，而且對照表指到的測試標題都存在。pre-commit hook 會跑全部測試。
- UI 樣式全部在手寫的 `src/ui/styles.css`（583 行），沒有 CSS framework 或元件庫。
- 互動原型 `prototypes/drawer-menu/index.html` 已驗證版面、斷點、焦點與收合行為；360 × 640 px 下弦清單底部在 442 px、開始鍵底部在 527 px。

## Goals / Non-Goals
**Goals:**
- 實作期間每個 commit 都能通過 pre-commit hook（lint、typecheck、全部測試、Playwright），不需要 `--no-verify`。
- 整個 UI 改用 shadcn/ui + Tailwind CSS v4，只引入 proposal 列出且已核准的相依套件。
- 實測回歸測試在每個 commit 都維持 PASS，且不修改 fixture。

**Non-Goals:**
- 節拍器、音階、和弦的實際功能（節拍器另開 `add-metronome`）。
- URL 路由、深層連結、瀏覽器上一頁在功能間切換。
- 選單開關的動畫。
- 保留或匯出舊的自訂調弦。

## Decisions

**1. Scenario 對照在實作期間讀「主規格 + 進行中 change 的 delta」。**
`readScenarios()` 先讀 `openspec/specs/*/spec.md`，再依字母順序套用 `openspec/changes/*/specs/*/spec.md`（排除 `archive/`）：ADDED 新增 requirement、MODIFIED 以 delta 的 Scenario 取代該 requirement 的 Scenario、REMOVED 刪除該 requirement，RENAMED 改名。如此刪除舊測試與調整 `mapping.ts` 可以在同一個 commit 完成，報告也呈現 change 完成後的狀態。archive 後沒有進行中的 change，結果與現在相同。`coverage.test.ts` 的 capability 集合改為包含 `navigation`。
- 尚未實作的 Scenario 在 `mapping.ts` 以 `pending: '<task 編號>'` 登記。`coverage.test.ts` 只允許來自進行中 change delta 的 Scenario 使用 `pending`（主規格原有且未被修改的 Scenario 不行）；`report:scenarios` 把 `pending` 列為未驗證並 exit 1，所以 `pnpm test:all` 在全部實作完之前不會通過，但 pre-commit hook（不跑 report）可以。被 MODIFIED 的 Scenario 在對應 task 完成前也標成 `pending`，不沿用舊測試。
- 替代方案：呼叫 `openspec show --json` 取得合併結果。CI 與 pre-commit 需要多裝 openspec CLI，且輸出格式不在我們控制內，不採用。
- 替代方案：先不刪測試，等 archive 再一次清掉 mapping。中間的 commit 仍留著已刪功能的程式碼，違反「一個 task 一個可運作的 commit」，而且 archive commit 會變得很大，不採用。
- 限制：同時有兩個以上進行中 change 修改同一個 requirement 時，結果依字母順序決定。目前只有一個 change，記錄下來，不處理。

**2. 頁面狀態放在記憶體，不進 URL。**
`App` 以 `useState<Route>` 管理目前功能（`'tuner' | 'metronome' | 'scales' | 'chords' | 'settings'`），重新載入一律回到調音頁面，符合 spec 的「預設頁面」。
- 替代方案：hash 路由（`#/settings`）。好處是重新載入保留頁面、Android 上一頁可以回到前一個功能；代價是要處理未知 hash、選單開啟時的上一頁行為，以及 PWA `start_url` 的測試。目前只有兩個真正的頁面（調音、設定），先不做。
- 替代方案：react-router。新增相依，不採用。
- 取捨：Android 在任何頁面按系統上一頁都會離開 App（與目前相同）。

**3. 選單：寬版用 shadcn `Sidebar`，窄版用全螢幕 Radix `Dialog`。**
斷點由 `useMediaQuery('(min-width: 900px)')` 決定（取代 shadcn `useIsMobile` 的 768 px），兩種呈現共用同一份選單項目元件（`NavItems`）。
- 寬：shadcn `Sidebar`，`collapsible="icon"`。`--sidebar-width` 設為 260 px、`--sidebar-width-icon` 設為 72 px；`SidebarProvider` 用受控的 `open`／`onOpenChange`，狀態存入 `tuner:v1`（決策 6），移除它內建的 cookie 寫入與 Ctrl/Cmd+B 快捷鍵（spec 沒有要求，也可能和瀏覽器快捷鍵衝突）。不設 `role="dialog"`。
- 窄：不用 `Sidebar` 內建的 `Sheet`（滑出式抽屜，原型階段已否決），改用 Radix `Dialog`，`DialogContent` 以 `fixed inset-0` 覆蓋整個視窗。Radix 提供焦點限制在選單內（Tab 循環）、Esc 關閉、背景 `aria-hidden` 與禁止捲動，關閉時預設把焦點還給 ☰（`DialogTrigger`）。選了項目而關閉時，在 `onCloseAutoFocus` 呼叫 `preventDefault()`，改由決策 4 把焦點移到新頁面的標題。開啟時以 `onOpenAutoFocus` 把焦點放到目前功能的項目。
- 斷點變化時一律把 `menuOpen` 設為 `false`。
- 替代方案：自己寫 `role="dialog"` + `inert` + Tab 循環（原本的決策，原型用的做法）。改用 shadcn 後 Radix 已提供且經過大量使用，不再自己維護。
- 替代方案：`Sidebar` 的行動版 `Sheet` 加 `w-full`。Sheet 帶有滑出的語意與 `side` 定位，且需要 `tw-animate-css` 才有一致的動畫類別，不採用。

**4. 切換頁面時焦點移到新頁面的標題。**
每個頁面的 `<h1>` 設 `tabIndex={-1}`，切換後在下一個 frame 呼叫 `focus()`。初次載入不移動焦點，避免螢幕閱讀器一開始就跳過內容。

**5. 頁面切換用卸載，不用隱藏。**
只掛載目前的頁面。`useTuner` 在調音頁面卸載時的 cleanup 已會停止擷取並釋放 wake lock，直接滿足「離開調音頁面時停止聆聽」，不必另外寫停止邏輯。
- 取捨：手動目標弦在離開後會回到自動選弦。spec 沒有要求保留，屬可接受的行為。
- 替代方案：全部掛載、以 `hidden` 切換。要自己在 route 改變時停止聆聽，而且隱藏的頁面仍在跑 `requestAnimationFrame`，不採用。

**6. 儲存資料：維持 `tuner:v1`，讀取時寬鬆、寫入時向下相容。**
- `Settings` 改為 `{ instrumentId, refA4, lang, navCollapsed }`。
- `parseStored` 不再驗證 `customTunings`（任何值都忽略），`selection.tuningId` 不再使用；`selection.instrumentId` 找不到對應樂器時退回預設樂器。`navCollapsed` 缺少時為 `false`。`version`、`refA4`、`lang` 的驗證維持不變，所以「儲存資料損毀」的行為不變。
- 寫入時仍寫出 `customTunings: []` 與 `selection: { instrumentId, tuningId: '<instrumentId>.standard' }`，讓 service worker 尚未更新的舊版 App 讀到新資料時仍能解析，而不是當成損毀。
- 替代方案：提升為 schema version 2。舊版 App 會把 v2 當成未知版本並退回預設值，新版也還是要寫 v1 → v2 的遷移，好處只有格式乾淨，不採用。
- 替代方案：收合狀態另存 `tuner:nav`。要重寫一套 unavailable／記憶體 fallback，不採用。
- 取捨：升級後第一次儲存設定時，舊的自訂調弦會被永久覆寫掉。proposal 已列為破壞性變更。

**7. 預設樂器改為小提琴只影響沒有儲存資料的使用者。**
`DEFAULT_INSTRUMENT_ID` 改為 `'violin'`。已有資料的使用者保留原本的樂器。依賴預設吉他的單元與 e2e 測試要明確指定樂器，不依賴預設值。

**8. DSP 與偵測範圍：拿掉 `null` 分支。**
`PipelineConfig.tuning` 改為必填的 `Tuning`，刪除 `CHROMATIC_RANGE` 與半音階的偏差計算；`detectionSettings` 只剩依弦計算的分支（下限為最低弦往下 `RANGE_MARGIN_SEMITONES = 3` 個半音，上限為 `max(DEFAULT_MAX_HZ = 2500, 最高弦往上 3 個半音)`），數值不變。刪除參考音播放時暫停偵測的路徑。
- 對實測回歸的影響：`fieldReplay` 本來就以小提琴標準調弦、樂器模式重播，走的是保留下來的分支，門檻常數（`IN_TUNE_*`、`DROPOUT_HOLD_MS`、`SWITCH_*`、`EMA_*`、`CLARITY_THRESHOLD`、`SILENCE_RMS`、`PEAK_K`）都不動，預期結果完全相同。若實測回歸出現任何差異，視為回歸錯誤，不調整期望值。
- 本 change 沒有需要實機校準的新常數。

**9. 圖示用 `lucide-react`。**
選單圖示（調音、節拍器、音階、和弦、設定、☰、關閉、收合）用 lucide 的個別 icon import（tree-shaking 只打包用到的），`aria-hidden="true"`，名稱由文字提供。實際選用的 icon 名稱在 4.1 決定並記在元件內。
- 替代方案：原型使用的 emoji。各平台字型不同，大小與基線對不齊，收合成 72 px 時特別明顯，不採用。
- 替代方案：inline SVG。shadcn 元件本身就以 lucide 為預設圖示來源，統一比較好維護。

**10. 收合時的文字與提示。**
收合時項目文字以 `sr-only` 隱藏（不是 `display: none`），accessible name 因此不變；提示用 `SidebarMenuButton` 的 `tooltip`（shadcn `Tooltip`，Radix），只在收合時啟用。e2e 以 hover 後出現的 `role="tooltip"` 內容與 accessible name 驗證「收合時的提示」，並截圖。
- 取捨：Radix Tooltip 在鍵盤聚焦時也會出現，觸控裝置不會。收合只在 ≥ 900 px 出現，而且 accessible name 仍在，可以接受。

**11. 元件拆分。**
```
App ─ AppShell（route、menuOpen、斷點、SidebarProvider）
       ├─ 寬：AppSidebar（shadcn Sidebar + NavItems）
       ├─ 窄：MenuDialog（Radix Dialog + NavItems）
       └─ 目前頁面
            ├─ TunerPage   讀數、樂器摘要、StringList、Start
            ├─ SettingsPage 樂器、RefPitchControl、LanguageSwitch
            └─ ComingSoonPage（節拍器／音階／和弦共用，傳入標題 key）
```
刪除 `TunerScreen`、`ModeSwitch`、`TuningPicker`、`TuningManager`、`CustomTuningEditor`、`ReferenceTonePanel`、`useTone`、`audio/tone.ts`、`data/customTunings.ts` 及其測試。`App` 的 `toneDeps` prop 一併移除。

**12. 資訊不只靠顏色。**
目前功能除了 `aria-current` 外，窄版用外框、寬版用左側 3 px 指示條加背景色（`SidebarMenuButton` 的 `isActive` 樣式再加上指示條），不只是文字變色。

**13. 採用 shadcn/ui + Tailwind CSS v4，整個 UI 一起改。**
- Tailwind 以 `@tailwindcss/vite` 接進 Vite（peer 支援 `vite ^8`），設定寫在 CSS（`@import "tailwindcss"`、`@theme`），不建立 `tailwind.config`。
- 配色：沿用現有配色，把現有 CSS 變數對應到 shadcn 的 token（`--background`、`--foreground`、`--primary`、`--muted`、`--border`、`--ring`、`--sidebar-*`）；準確狀態的綠色與非準確的紅色另設 `--in-tune`、`--off-tune`，不採用 shadcn 預設的中性色主題。
- 既有元件（`Readout`、`Gauge`、`StringList`、`RefPitchControl`、`LanguageSwitch`、`UpdateNotice`、開始鍵）全部改用 Tailwind class，按鈕與輸入框用 shadcn `Button`、`Input`，`styles.css` 最後只留 Tailwind 入口與 theme token。`Gauge` 的 SVG 繪圖保留，只把顏色與粗細改成 token。
- 樂器與語言選單保留原生 `<select>`、弦清單保留 `role="group"` 內的 button，只套 Tailwind class，不改用 shadcn `Select`、`ToggleGroup`：
  - `ToggleGroup` 會把弦清單變成 `radiogroup`，只剩一個選取狀態；目前的弦清單用 `aria-pressed`（手動指定的弦）與 `aria-current`（正在量測的弦）表達兩件不同的事，而且鍵盤操作會從 Tab 逐一走訪變成方向鍵。
  - shadcn `Select` 是 Radix listbox，手機上會失去系統原生的選單 UI，jsdom 也要補 `hasPointerCapture`、`scrollIntoView` 才能測試。調音器主要在手機上使用，原生 picker 比較好按。
  - 取捨：這兩種控制項的外觀由 Tailwind class 自行維持與 shadcn 一致，不跟著 shadcn 上游更新。
- 替代方案：只有新的導覽用 shadcn，既有元件保留 `styles.css`。兩套樣式系統並存，preflight 仍會影響既有元件，使用者選擇整個 UI 一起改。
- 替代方案：繼續手寫 CSS、不加相依（原本的決策）。使用者決定改用 shadcn + Tailwind。
- 對 DSP 與實測回歸沒有影響：只動 `src/ui`、`src/components`、`src/lib` 與 CSS。

**14. shadcn 元件來源與裁剪。**
- 不執行 shadcn CLI（它本身約 20 個相依會在本機執行，來源未逐一確認）。直接從 shadcn registry 取得元件原始碼（MIT，`https://ui.shadcn.com/r/styles/new-york-v4/<name>.json`），手動放進 `src/components/ui/`，檔頭註明來源 URL 與取得日期。不放 `components.json`。
- import 從 `radix-ui` 整合套件改成個別的 `@radix-ui/react-*`，SBOM 只含用到的 primitive。
- 只保留用到的元件、export 與 variant。`sidebar.tsx` 原本約 25 個 export，只留實際使用的部分，`SidebarRail`、`SidebarInput`、`Skeleton` 這類不用的刪掉。理由是這些檔案計入 coverage，而且不能加 exclude。
- 元件內的 `data-slot`、動畫類別（需要 `tw-animate-css`）移除或改成 Tailwind 內建的 `transition`。
- `buttonVariants` 這類非元件 export 會觸發 `react-refresh/only-export-components`，拆到 `*-variants.ts`，不用 `eslint-disable`。
- `cn()` 放在 `src/lib/utils.ts`（`clsx` + `tailwind-merge`）。`@/` path alias 同時設在 `tsconfig` 的 `paths` 與 Vite 的 `resolve.alias`，vitest 共用 Vite 設定。
- 替代方案：執行 `pnpm dlx shadcn add`。操作較快，但 CLI 的相依鏈無法事先確認來源，不採用。

## Risks / Trade-offs
- [Scenario 讀取器自己解析 delta，格式與 openspec CLI 的理解可能不一致] → 在 `scenarios.test` 以固定的 markdown fixture 測 ADDED／MODIFIED／REMOVED／RENAMED；收尾時比對 `openspec show drawer-menu --json --deltas-only` 的 requirement 清單與讀取器的結果。
- [已安裝 PWA 的使用者更新後失去半音階、替代調弦、自訂調弦與參考音] → 更新提示維持 prompt 模式，README 與 release 說明列出移除項目。無法保留功能，屬已接受的破壞性變更。
- [Radix Dialog 在 iOS Safari／已安裝 PWA 上的焦點與捲動鎖定行為] → 全頁選單本來就蓋住整個畫面，點不到背後；實機確認列為獨立 task。
- [Tailwind preflight 與改寫 `styles.css` 改變既有外觀，可能讓 360 × 640 第一屏不再成立] → 3.3 以 Playwright 量測讀數、弦清單與開始鍵的位置並截圖，觸控目標維持至少 44 px。
- [複製進來的 shadcn 程式碼拉低 coverage] → 依決策 14 裁剪，每個元件都有單元或 e2e 測試涵蓋；收尾時確認整體至少 80%、diff 至少 85%。
- [手動複製的 shadcn 元件之後不會自動跟上游更新] → 檔頭記錄來源 URL 與取得日期；上游有安全性修正時手動比對。shadcn 的設計本來就是複製後自行維護。
- [新增相依的 transitive 套件（例如 Tailwind 的 `jiti`、`lightningcss`、`@tailwindcss/oxide`，Radix 的 `react-remove-scroll`、`aria-hidden`、`@floating-ui/*`）] → 每個相依變更 task 都跑 `pnpm run sbom:verify` 並回報；命中就停下來，回報相依鏈並提出替代方案。
- [小螢幕從設定改樂器後要再開選單回調音，多一步] → 樂器摘要點一下就到設定，設定頁面不加返回鍵（原型階段已否決）。之後若使用回饋不好再評估。
- [頁面卸載會丟掉手動目標弦] → 見決策 5，spec 沒有要求保留。
- [預設樂器改變讓既有 e2e 隱含依賴吉他的案例失敗] → 這些案例在對應 task 內改為明確選擇樂器。

## Migration Plan
- 部署：照常合併到 master，GitHub Actions 部署到 Pages。已安裝 PWA 的使用者會看到更新提示，按下後套用。
- 資料：不需要遷移步驟，讀取時相容（決策 6）。
- Rollback：revert merge commit 並重新部署。新版寫入的資料仍是合法的 v1（含 `customTunings: []` 與標準調弦 selection），舊版可以讀取；只是 rollback 前已被覆寫的自訂調弦無法復原。
