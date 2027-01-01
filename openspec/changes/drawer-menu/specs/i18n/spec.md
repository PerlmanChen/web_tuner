## MODIFIED Requirements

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
