# i18n Specification

## Purpose
定義語言支援，讓應用程式可用英文（預設）與繁體中文操作。

## Requirements

### Requirement: 支援的語言
系統 SHALL 支援英文（`en`）與繁體中文（`zh-Hant`），並以英文作為預設與 fallback 語言。

#### Scenario: 預設
- **WHEN** 瀏覽器語言既不是英文也不是中文
- **THEN** UI 以英文顯示

#### Scenario: 中文瀏覽器
- **WHEN** 瀏覽器語言為 `zh-TW`、`zh-HK` 或 `zh-Hant`
- **THEN** 首次造訪時 UI 以繁體中文顯示

#### Scenario: 簡體中文瀏覽器
- **WHEN** 瀏覽器語言為 `zh-CN`
- **THEN** UI 以英文顯示

### Requirement: 手動切換語言
系統 SHALL 讓使用者隨時切換語言而不需重新載入，並 SHALL 在該裝置上記住選擇。

#### Scenario: 切換
- **WHEN** 使用者選擇繁體中文
- **THEN** 所有 UI 文字立即變更，且重新載入後仍維持

### Requirement: 完整翻譯
系統 SHALL 翻譯所有面向使用者的文字，包含樂器名稱、選單項目與頁面標題、「即將推出」說明、錯誤訊息與更新提示，並 SHALL 讓音名（例如 E2、C#3）不受語言影響。

#### Scenario: 缺少 key
- **WHEN** 繁體中文缺少某個翻譯 key
- **THEN** 顯示英文文字

#### Scenario: Key 對等
- **WHEN** 執行測試套件
- **THEN** 若英文與繁體中文語系檔的 key 不一致，測試失敗

#### Scenario: 選單與頁面翻譯
- **WHEN** 目前語言為繁體中文
- **THEN** 選單項目顯示為調音、節拍器、音階、和弦、設定，「即將推出」說明也以繁體中文顯示

### Requirement: 文件語言
系統 SHALL 讓文件的 `lang` 屬性與目前啟用的語言保持同步。

#### Scenario: 語言變更
- **WHEN** 目前語言切換為繁體中文
- **THEN** `<html lang>` 為 `zh-Hant`
