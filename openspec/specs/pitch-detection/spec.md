# pitch-detection Specification

## Purpose
定義應用程式如何擷取麥克風音訊，並轉成調音器可顯示的穩定音名與 cents 偏差。

## Requirements

### Requirement: 由使用者手勢啟動麥克風擷取
系統 SHALL 僅在使用者明確操作（Start 控制項）之後才啟動麥克風擷取，且 SHALL 以關閉回音消除、雜訊抑制與自動增益控制的方式要求音訊。

#### Scenario: 要求啟動
- **WHEN** 使用者操作 Start 控制項並允許麥克風權限
- **THEN** 系統開始音高偵測並顯示聆聽狀態

#### Scenario: 權限被拒
- **WHEN** 使用者拒絕麥克風權限
- **THEN** 系統顯示在地化的錯誤訊息，說明需要麥克風存取權，並提供重試

#### Scenario: 沒有可用麥克風
- **WHEN** 沒有可用的音訊輸入裝置
- **THEN** 系統顯示在地化的錯誤訊息，且不進入聆聽狀態

#### Scenario: 不自動啟動
- **WHEN** 應用程式載入
- **THEN** 在使用者操作之前，系統不會要求麥克風存取

### Requirement: 音高估計準確度
系統 SHALL 在最低支援頻率到 2000 Hz 之間，對穩定的單音訊號估計基頻，誤差在 ±1 cent 內；對於基頻弱於第二泛音的訊號，系統 SHALL NOT 回報八度錯誤。

#### Scenario: 純音
- **WHEN** 輸入為穩定的 440 Hz sine 波
- **THEN** 偵測頻率與 440 Hz 相差在 ±1 cent 內

#### Scenario: 基頻偏弱的豐富泛音音色
- **WHEN** 輸入為 196 Hz 的類 sawtooth 訊號，且基頻振幅低於第二泛音
- **THEN** 偵測頻率與 196 Hz 相差在 ±5 cents 內，且不是 392 Hz

#### Scenario: 低音弦範圍
- **WHEN** 輸入為穩定的 65.41 Hz 音（C2）
- **THEN** 偵測頻率與 65.41 Hz 相差在 ±1 cent 內

### Requirement: 靜音與雜訊處理
當訊號音量低於雜訊門檻或偵測信心偏低時，系統 SHALL 回報沒有音高。

#### Scenario: 靜音
- **WHEN** 輸入音量低於門檻
- **THEN** 不回報音名或 cents 值，顯示為閒置狀態

#### Scenario: 無音高的雜訊
- **WHEN** 輸入為寬頻雜訊
- **THEN** 不回報音名或 cents 值

### Requirement: 頻率轉音名
系統 SHALL 依目前的參考音高（預設 A4 = 440 Hz），把偵測頻率轉成最接近的十二平均律音名（含八度）與帶正負號的 cents 偏差。

#### Scenario: 音準正確
- **WHEN** 偵測頻率為 440 Hz，參考音高 A4 = 440 Hz
- **THEN** 系統回報 A4，偏差 0 cents

#### Scenario: 偏高
- **WHEN** 偵測頻率比 A4 高 5 cents
- **THEN** 系統回報 A4，偏差 +5 cents

#### Scenario: 自訂參考音高
- **WHEN** 參考音高為 415 Hz，且偵測頻率為 415 Hz
- **THEN** 系統回報 A4，偏差 0 cents

### Requirement: 顯示平滑
系統 SHALL 對回報的 cents 偏差做平滑處理，使穩定輸入不會讓指示器抖動超過 2 cents。

#### Scenario: 穩定音帶有小幅波動
- **WHEN** 連續的估計值在穩定音高附近的變動小於 ±3 cents
- **THEN** 顯示的 cents 偏差變動不超過 2 cents

### Requirement: 偵測範圍隨調弦調整
系統 SHALL 把可偵測頻率範圍限制在所選調弦最低弦再往下幾個半音的邊界內，並 SHALL 為較低的自訂調弦放寬範圍。

#### Scenario: 自訂低音調弦
- **WHEN** 自訂調弦含有低於 C2 的弦
- **THEN** 系統仍能偵測該弦的音高

### Requirement: 參考音播放時暫停
系統 SHALL 在參考音播放期間暫停音高偵測。

#### Scenario: 音調播放中
- **WHEN** 偵測進行中啟動參考音
- **THEN** 偵測暫停，並在音調停止後恢復
