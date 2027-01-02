# tuner-ui Specification

## Purpose
定義調音畫面：選弦、指示器、準確回饋，以及跨裝置尺寸的版面。

## Requirements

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

### Requirement: 調音指示器
系統 SHALL 顯示偵測到的音名、八度、以 Hz 表示的頻率，以及標示 -50 到 +50 cents 偏差的指針或長條，並提供不只依賴顏色的調高／調低方向提示。

#### Scenario: 偏低
- **WHEN** 偵測音高比目標低 20 cents
- **THEN** 指示器位於偏低一側，並顯示「調高」提示

#### Scenario: 超出指示器範圍
- **WHEN** 偏差超過 ±50 cents
- **THEN** 指示器停在對應的一端

### Requirement: 準確回饋
當偏差在 ±5 cents 內維持至少 500 ms 時，系統 SHALL 進入準確狀態；進入後 SHALL 維持該狀態直到偏差超過 ±8 cents（遲滯），避免在 ±5 cents 邊界附近閃爍。偵測到音高時，系統 SHALL 以綠色顯示準確狀態的音名與指針並加粗指針，以紅色顯示非準確狀態；畫面上 SHALL NOT 顯示「準確」之類的文字，但 SHALL 透過螢幕閱讀器的 live 文字讀出準確狀態。

#### Scenario: 達到準確
- **WHEN** 偏差在 ±5 cents 內維持 500 ms
- **THEN** 音名與指針顯示綠色，且指針加粗

#### Scenario: 短暫經過
- **WHEN** 偏差在 ±5 cents 內的時間少於 500 ms
- **THEN** 音名與指針維持紅色

#### Scenario: 偏離
- **WHEN** 已在準確狀態，且偏差超過 ±8 cents
- **THEN** 音名與指針改回紅色，指針恢復一般粗細

#### Scenario: 邊界遲滯
- **WHEN** 已在準確狀態，且偏差介於 ±5 與 ±8 cents 之間
- **THEN** 維持綠色

#### Scenario: 離開後重新進入
- **WHEN** 準確狀態因偏差超過 ±8 cents 被清除，之後偏差回到 ±5 與 ±8 cents 之間
- **THEN** 維持紅色，直到偏差回到 ±5 cents 內並再維持 500 ms

#### Scenario: 沒有音高
- **WHEN** 沒有偵測到音高
- **THEN** 音名與指針不顯示紅色或綠色

#### Scenario: 不顯示準確文字
- **WHEN** 進入準確狀態
- **THEN** 畫面上不出現「準確」文字，而螢幕閱讀器的 live 文字讀出準確狀態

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

### Requirement: 聆聽時螢幕保持喚醒
在瀏覽器支援時，系統 SHALL 在聆聽期間要求螢幕 wake lock，且在不支援的情況下 SHALL 正常運作。

#### Scenario: 支援
- **WHEN** 在支援 wake lock 的瀏覽器中開始聆聽
- **THEN** 螢幕保持喚醒，直到停止聆聽

#### Scenario: 不支援
- **WHEN** 瀏覽器不支援 wake lock
- **THEN** 聆聽正常運作，且不顯示任何錯誤
