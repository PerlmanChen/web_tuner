# pwa Specification

## Purpose
定義可安裝性與離線行為，讓調音器能像原生 App 一樣在桌機、平板與手機上使用。

## Requirements

### Requirement: 可安裝
系統 SHALL 提供 web app manifest，包含名稱、簡短名稱、圖示（含 192 px、512 px 與 maskable 圖示）、standalone 顯示模式、主題色，以及與部署 base path 相符的 start URL 與 scope。

#### Scenario: 符合安裝提示條件
- **WHEN** 以 Chrome 稽核已部署的網站
- **THEN** 符合可安裝性條件

#### Scenario: GitHub Pages 上的正確 scope
- **WHEN** 從 `https://<user>.github.io/<repo>/` 安裝應用程式
- **THEN** 它以 standalone 模式在該路徑啟動

### Requirement: 離線使用
系統 SHALL 快取首次成功載入後執行所需的所有靜態資產，且音高偵測與音調產生 SHALL 在沒有網路時也能運作。

#### Scenario: 離線重新載入
- **WHEN** 使用者已載入過應用程式，之後在沒有網路時重新載入
- **THEN** 應用程式可載入且調音器可運作

### Requirement: 更新處理
系統 SHALL 偵測新版本並告知使用者有可用更新，僅在使用者同意後才套用，且 SHALL NOT 中斷進行中的聆聽 session。

#### Scenario: 有新版本
- **WHEN** 應用程式開啟期間安裝了新的 service worker
- **THEN** 顯示更新提示，且目前的 session 持續進行

#### Scenario: 接受更新
- **WHEN** 使用者接受更新
- **THEN** 應用程式重新載入並使用新版本

### Requirement: 資料不離開裝置
系統 SHALL 在本機處理音訊，且 SHALL NOT 將音訊或使用資料傳送到任何伺服器。

#### Scenario: 檢視網路請求
- **WHEN** 應用程式在聆聽時執行
- **THEN** 不會發出攜帶音訊或使用者資料的網路請求
