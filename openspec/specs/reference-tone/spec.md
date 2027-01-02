# reference-tone Specification

## Purpose
定義可調的參考音高（A4），以及它如何套用到音名換算與各弦的目標頻率。

## Requirements

### Requirement: 參考音高設定
系統 SHALL 在設定頁面讓使用者在 415 Hz 到 466 Hz 之間以 1 Hz 為單位設定 A4 的參考音高，預設 440 Hz，並 SHALL 套用到音名換算與各弦的目標頻率。

#### Scenario: 變更參考音高
- **WHEN** 使用者把 A4 設為 432 Hz
- **THEN** 偵測到的 432 Hz 會回報為 A4、偏差 0 cents，且 Violin A 弦的目標頻率為 432 Hz

#### Scenario: 超出範圍
- **WHEN** 使用者輸入 400 Hz
- **THEN** 該值被拒絕或限制為 415 Hz，並告知使用者

#### Scenario: 重設
- **WHEN** 使用者按下 Reset
- **THEN** 參考音高恢復為 440 Hz
