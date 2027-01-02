# Tuner

在瀏覽器裡使用的樂器調音器，桌機、平板、手機都能用，安裝成 PWA 後可以離線使用。音訊只在裝置上處理，不會傳到任何伺服器。

## 功能

- **調音**：小提琴（預設）、中提琴、大提琴、吉他、烏克麗麗，各一種標準調弦。會自動判斷正在拉（彈）的是哪條弦，也可以手動指定。
- **準確判定**：偏差在 ±5 cents 內維持 500 ms 會轉成綠色，指針加粗；超過 ±8 cents 才轉回紅色（遲滯）。
- **導覽**：選單有調音、節拍器、音階、和弦、設定。手機用左上角 ☰ 開啟全頁選單，桌機（寬度 900 px 以上）用左側固定的 side menu，可以收合成只剩圖示。
- **設定**：樂器、參考音高（A4 可設在 415–466 Hz）、語言。
- **語言**：English、繁體中文，預設依瀏覽器語言。

節拍器、音階、和弦目前只有「即將推出」頁面，功能還沒實作。

行為的完整定義在 [`openspec/specs/`](openspec/specs/)。

## 開發

需要 Node 22 以上與 pnpm。

```bash
pnpm install
pnpm dev              # http://localhost:5173
pnpm build            # 先 typecheck 再 vite build
pnpm preview
```

UI 使用 Tailwind CSS v4 與 shadcn/ui。shadcn 元件的原始碼直接放在 `src/components/ui/`，檔頭註明來源與取得日期；修改時請一併更新註解，不要改用 shadcn CLI 重新產生。

部署到 repository 子路徑時，用 `BASE_PATH` 指定路徑：

```bash
BASE_PATH=/web_tuner/ pnpm build
```

## 測試

```bash
pnpm lint
pnpm typecheck
pnpm test             # 單元測試（含實測回歸）
pnpm test:coverage
pnpm test:e2e         # Playwright，對 dev server
pnpm test:pwa         # Playwright，對 build 後的 preview（離線、安裝性）
pnpm test:all         # 全部跑完並產出 Scenario 對照報告
```

- e2e 測試報告寫到 `test-reports/YYYY-MM-DD_HHMM_<名稱>.md`，截圖會嵌在報告裡。
- `pnpm test:all` 會把每個 spec Scenario 對照到測試結果；只要有 Scenario 失敗、沒有執行，或實測回歸沒有通過，就會以失敗結束。
- 本機已經有 dev server 佔用 5173 時，加上 `E2E_BASE_URL=http://localhost:5173`。

### 實測回歸

`src/test/fixtures/field/` 存放真實小提琴的撥奏讀數與弓奏錄音，內容以 `MANIFEST.json` 的 SHA-256 鎖定。以下任一情況都會讓測試失敗：

- 資料被修改、刪除，或加入未登記的檔案
- 測試被 `skip`、`only` 或 `todo`
- 門檻退化

要更新實測資料時，請新增檔案並登記到 manifest，不要修改既有的檔案。

## 部署

push 到預設 branch 後，GitHub Actions 會依序執行 lint、typecheck、含 coverage 的單元測試、SBOM 檢查、e2e、PWA 測試與 build，全部通過才會發佈到 GitHub Pages。repository 的 Pages 來源要設為「GitHub Actions」。

## 供應鏈

SBOM（含間接相依）不得包含中國來源的套件。新增或升級相依套件後，請執行：

```bash
pnpm run sbom:verify
```

目前已核准的例外只有 Vite 生態系的 5 個套件，清單在 `scripts/sbom/blocklist.ts`。
