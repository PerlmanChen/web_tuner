# reference-tone Specification

## Purpose
定義音叉式參考音，以及調音器與音調產生器共用的可調參考音高。

## Requirements

### Requirement: 音叉式音調
系統 SHALL 針對以音名與八度選定的音播放連續的 sine 音調，與所選樂器及調弦無關，預設為 A4。

#### Scenario: 預設音調
- **WHEN** 使用者未選擇音就按下 Play
- **THEN** 播放目前參考音高下的 A4 頻率

#### Scenario: 選擇任意音
- **WHEN** 使用者選擇 C#3 並按下 Play
- **THEN** 播放 C#3 的頻率（相對於參考音高）

#### Scenario: 停止
- **WHEN** 使用者按下 Stop
- **THEN** 音調結束

### Requirement: 無爆音的開始與停止
系統 SHALL 以約 20 ms 的時間淡入與淡出音調，避免聽到爆音。

#### Scenario: 開始與停止
- **WHEN** 音調開始或停止
- **THEN** gain 以 ramp 漸變，而不是瞬間跳變

### Requirement: 參考音高設定
系統 SHALL 讓使用者在 415 Hz 到 466 Hz 之間以 1 Hz 為單位設定 A4 的參考音高，預設 440 Hz，並 SHALL 同時套用到偵測與音調產生器。

#### Scenario: 變更參考音高
- **WHEN** 使用者把 A4 設為 432 Hz
- **THEN** A4 的音調為 432 Hz，且偵測到的 432 Hz 會回報為 A4、偏差 0 cents

#### Scenario: 超出範圍
- **WHEN** 使用者輸入 400 Hz
- **THEN** 該值被拒絕或限制為 415 Hz，並告知使用者

#### Scenario: 重設
- **WHEN** 使用者按下 Reset
- **THEN** 參考音高恢復為 440 Hz

### Requirement: 由使用者手勢播放音調
系統 SHALL 僅由使用者操作來啟動音訊輸出，使其能在行動裝置的自動播放限制下運作。

#### Scenario: iOS Safari
- **WHEN** 使用者在 iOS Safari 上點按 Play
- **THEN** 可聽到音調
