## MODIFIED Requirements

### Requirement: 偵測範圍隨調弦調整
系統 SHALL 把可偵測頻率範圍的下限設為目前樂器最低弦往下 3 個半音，上限設為 2500 Hz 與最高弦往上 3 個半音兩者中較高者；切換樂器時 SHALL 立即套用新範圍。

#### Scenario: 大提琴 C 弦
- **WHEN** 選取 Cello，且輸入為穩定的 65.41 Hz 音（C2）
- **THEN** 系統偵測到 C2，偏差在 ±1 cent 內

#### Scenario: 自訂低音調弦
- **WHEN** 舊版儲存資料選取 Cello 上一個含有低於 C2 之弦的自訂調弦
- **THEN** 偵測範圍改依 Cello 標準調弦計算，下限為 55.0 Hz（參考音高 440 Hz，誤差 ±0.1 Hz）

#### Scenario: 切換樂器後套用新範圍
- **WHEN** 使用者從 Violin 改為 Cello
- **THEN** 偵測範圍下限變為 C2 往下 3 個半音（參考音高 440 Hz 時為 55.0 Hz，誤差 ±0.1 Hz）

## REMOVED Requirements

### Requirement: 參考音播放時暫停
**Reason**: 參考音（音叉式音調）已移除，不再有播放中需要暫停偵測的情況。
**Migration**: 無需操作。
