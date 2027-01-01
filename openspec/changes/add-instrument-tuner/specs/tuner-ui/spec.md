## Purpose
定義調音畫面：模式、選弦、指示器、準確回饋，以及跨裝置尺寸的版面。

## ADDED Requirements

### Requirement: 調音模式
系統 SHALL 提供回報最近音名的半音階（Chromatic）模式，以及回報與所選調弦目標弦之偏差的樂器（Instrument）模式。

#### Scenario: 半音階
- **WHEN** 啟用 Chromatic 模式並播放 330 Hz 的音
- **THEN** 畫面顯示 E4 與相對於 E4 的 cents 偏差

#### Scenario: 樂器模式、自動目標
- **WHEN** 啟用自動選弦的 Instrument 模式，且使用者彈奏接近 D3 的弦
- **THEN** D3 弦被標示，並顯示相對於 D3 的 cents 偏差

#### Scenario: 樂器模式、手動目標
- **WHEN** 使用者點選某條弦作為手動目標
- **THEN** 不論哪條弦最近，偏差都相對於該弦顯示，直到使用者回到自動選弦

### Requirement: 調音指示器
系統 SHALL 顯示偵測到的音名、八度、以 Hz 表示的頻率，以及標示 -50 到 +50 cents 偏差的指針或長條，並提供不只依賴顏色的調高／調低方向提示。

#### Scenario: 偏低
- **WHEN** 偵測音高比目標低 20 cents
- **THEN** 指示器位於偏低一側，並顯示「調高」提示

#### Scenario: 超出指示器範圍
- **WHEN** 偏差超過 ±50 cents
- **THEN** 指示器停在對應的一端

### Requirement: 準確回饋
當偏差在 ±5 cents 內維持至少 500 ms 時，系統 SHALL 顯示準確狀態；偏差超過 ±5 cents 時，SHALL 離開該狀態。

#### Scenario: 達到準確
- **WHEN** 偏差在 ±5 cents 內維持 500 ms
- **THEN** 顯示準確狀態，並附視覺與文字提示

#### Scenario: 短暫經過
- **WHEN** 偏差在 ±5 cents 內的時間少於 500 ms
- **THEN** 不顯示準確狀態

#### Scenario: 偏離
- **WHEN** 已顯示準確狀態，且偏差超過 ±5 cents
- **THEN** 準確狀態被清除

### Requirement: 響應式版面
系統 SHALL 在手機、平板與桌機的直向與橫向視窗都可使用，不需水平捲動，且觸控目標至少 44 px。

#### Scenario: 手機直向
- **WHEN** 視窗寬度為 360 px
- **THEN** 所有控制項不需水平捲動即可觸及

#### Scenario: 平板橫向
- **WHEN** 視窗為 1024 px 寬、768 px 高
- **THEN** 指示器與弦清單不需垂直捲動即可看見

### Requirement: 無障礙基本要求
系統 SHALL 為控制項提供可存取的名稱、桌機上的鍵盤操作，以及目前音名與 cents 偏差的 live 文字讀出。

#### Scenario: 鍵盤
- **WHEN** 桌機使用者以鍵盤瀏覽
- **THEN** Start/Stop、模式、樂器、調弦與弦控制項皆可聚焦並可操作

### Requirement: 聆聽時螢幕保持喚醒
在瀏覽器支援時，系統 SHALL 在聆聽期間要求螢幕 wake lock，且在不支援的情況下 SHALL 正常運作。

#### Scenario: 支援
- **WHEN** 在支援 wake lock 的瀏覽器中開始聆聽
- **THEN** 螢幕保持喚醒，直到停止聆聽

#### Scenario: 不支援
- **WHEN** 瀏覽器不支援 wake lock
- **THEN** 聆聽正常運作，且不顯示任何錯誤
