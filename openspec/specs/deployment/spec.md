# deployment Specification

## Purpose
定義應用程式如何建置並發佈到 GitHub Pages，以及發佈前必須通過的品質關卡。

## Requirements

### Requirement: 適用 GitHub Pages 的靜態建置
系統 SHALL 產出純 client 端的靜態 bundle，其資產 URL、manifest 與 service worker scope 在 GitHub Pages 的 repository 子路徑下都能正常運作。

#### Scenario: 子路徑資產
- **WHEN** 網站從 `/<repo>/` 提供服務
- **THEN** 所有 script、樣式、圖示與 manifest 皆可載入，沒有 404

#### Scenario: 不依賴伺服器
- **WHEN** bundle 由任何靜態檔案主機提供服務
- **THEN** 應用程式不需要 server-side rendering 或 rewrite 即可運作

### Requirement: 自動化部署
系統 SHALL 透過 GitHub Actions workflow，在 install、lint、typecheck 與測試通過後，於推送到預設 branch 時部署到 GitHub Pages。

#### Scenario: Pipeline 全數通過
- **WHEN** 有 commit 進入預設 branch 且所有檢查通過
- **THEN** 網站會被發佈

#### Scenario: 檢查失敗
- **WHEN** lint、typecheck 或測試失敗
- **THEN** 不會發佈任何內容

### Requirement: 供應鏈檢查
系統 SHALL 在 CI 中產生 SBOM，並在其中包含中國來源黑名單的元件時讓檢查失敗，但已明確核准的 Vite 生態系套件除外。

#### Scenario: 黑名單相依
- **WHEN** 新增了黑名單上的相依套件
- **THEN** CI job 失敗

#### Scenario: 已核准的例外
- **WHEN** SBOM 包含 `vite`、`vite-plugin-pwa` 或 `vitest`
- **THEN** 檢查不會因這些套件而失敗
