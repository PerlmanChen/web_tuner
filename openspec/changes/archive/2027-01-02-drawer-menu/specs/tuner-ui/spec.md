## MODIFIED Requirements

### Requirement: 調音模式
系統 SHALL 只提供樂器（Instrument）模式：偵測結果一律與目前樂器標準調弦的弦比對，並回報與目標弦的偏差。目標弦 SHALL 可為自動選弦或使用者手動指定的弦。系統 SHALL NOT 提供半音階（Chromatic）模式或模式切換控制項。

#### Scenario: 樂器模式、自動目標
- **WHEN** 啟用自動選弦的 Instrument 模式，且使用者彈奏接近 D3 的弦
- **THEN** D3 弦被標示，並顯示相對於 D3 的 cents 偏差

#### Scenario: 樂器模式、手動目標
- **WHEN** 使用者點選某條弦作為手動目標
- **THEN** 不論哪條弦最近，偏差都相對於該弦顯示，直到使用者回到自動選弦

#### Scenario: 半音階
- **WHEN** 選取 Violin 並以自動選弦播放 330 Hz 的音
- **THEN** 目標弦為最近的 D4，偏差相對於 D4 顯示，而不是顯示 E4 的半音階讀數；調音頁面與設定頁面都沒有 Chromatic／Instrument 模式切換控制項

### Requirement: 響應式版面
系統 SHALL 在手機、平板與桌機的直向與橫向視窗都可使用，不需水平捲動，且觸控目標至少 44 px。手機直向時，調音頁面的讀數、弦清單與開始鍵 SHALL 在第一屏內，不需垂直捲動。

#### Scenario: 手機直向
- **WHEN** 視窗寬度為 360 px
- **THEN** 所有控制項不需水平捲動即可觸及

#### Scenario: 手機直向第一屏
- **WHEN** 視窗為 360 × 640 px 並顯示調音頁面
- **THEN** 讀數、弦清單與開始鍵都在視窗內，不需垂直捲動

#### Scenario: 平板橫向
- **WHEN** 視窗為 1024 px 寬、768 px 高
- **THEN** side menu、指示器與弦清單不需垂直捲動即可看見

### Requirement: 無障礙基本要求
系統 SHALL 為控制項提供可存取的名稱、桌機上的鍵盤操作，以及目前音名與 cents 偏差的 live 文字讀出。

#### Scenario: 鍵盤
- **WHEN** 桌機使用者以鍵盤瀏覽
- **THEN** side menu 項目與收合按鈕、Start/Stop、樂器摘要、弦控制項，以及設定頁面的樂器、參考音高與語言控制項皆可聚焦並可操作
