# instrument-tunings Specification

## Purpose
定義內建樂器與調弦、自訂調弦，以及它們如何儲存在使用者的裝置上。

## Requirements

### Requirement: 內建樂器與調弦
系統 SHALL 提供下列內建樂器與調弦，弦依演奏順序列出：
- 小提琴（Violin）：Standard G3 D4 A4 E5
- 中提琴（Viola）：Standard C3 G3 D4 A4
- 大提琴（Cello）：Standard C2 G2 D3 A3
- 吉他（Guitar）：Standard E2 A2 D3 G3 B3 E4；Drop D D2 A2 D3 G3 B3 E4；DADGAD D2 A2 D3 G3 A3 D4；Open G D2 G2 D3 G3 B3 D4；Half-step down Eb2 Ab2 Db3 Gb3 Bb3 Eb4
- 烏克麗麗（Ukulele）：Standard G4 C4 E4 A4；Baritone D3 G3 B3 E4

#### Scenario: 樂器清單
- **WHEN** 使用者開啟樂器選單
- **THEN** 列出 Violin、Viola、Cello、Guitar 與 Ukulele

#### Scenario: 吉他調弦
- **WHEN** 使用者選擇 Guitar
- **THEN** 提供 Standard、Drop D、DADGAD、Open G 與 Half-step down

#### Scenario: 烏克麗麗 re-entrant 順序
- **WHEN** 使用者選擇 Ukulele Standard
- **THEN** 弦以 G4 C4 E4 A4 的順序顯示，即使 G4 高於 C4

### Requirement: 自訂調弦
系統 SHALL 讓使用者針對所選樂器，逐弦設定音高（音名與八度）來建立自訂調弦，並 SHALL 維持該樂器的弦數。

#### Scenario: 建立自訂調弦
- **WHEN** 使用者編輯 Guitar 調弦，把第 6 弦設為 C2 並命名後存檔
- **THEN** 該調弦出現在 Guitar 的調弦清單中且可被選取

#### Scenario: 允許非遞增順序
- **WHEN** 使用者以非遞增順序設定各弦
- **THEN** 系統接受並依輸入順序顯示

#### Scenario: 無效音高
- **WHEN** 使用者輸入超出支援範圍 16 Hz 至 4200 Hz 的音高
- **THEN** 系統拒絕該值並顯示驗證訊息

### Requirement: 自訂調弦管理
系統 SHALL 讓使用者重新命名與刪除自訂調弦，且 SHALL NOT 允許修改或刪除內建調弦。

#### Scenario: 刪除自訂調弦
- **WHEN** 使用者刪除目前選取中的自訂調弦
- **THEN** 系統移除該調弦，並改選該樂器的 Standard 調弦

#### Scenario: 內建調弦受保護
- **WHEN** 使用者檢視內建調弦
- **THEN** 不提供重新命名與刪除操作，並提供「複製為自訂調弦」操作

### Requirement: 持久化
系統 SHALL 將自訂調弦、最後選取的樂器與調弦，以及參考音高，連同 schema 版本一併存入裝置的 local storage。

#### Scenario: 重新載入
- **WHEN** 使用者選擇 Guitar Drop D 後重新載入應用程式
- **THEN** 再次選取 Guitar Drop D

#### Scenario: 儲存資料損毀
- **WHEN** 儲存的資料無法解析，或 schema 版本未知
- **THEN** 系統退回預設值且不會崩潰，並在使用者儲存變更之前不覆寫無法讀取的資料

#### Scenario: Storage 無法使用
- **WHEN** local storage 無法使用
- **THEN** 應用程式在該 session 內以記憶體狀態運作

### Requirement: 最近弦偵測
在啟用自動選弦的樂器模式下，系統 SHALL 選擇目前調弦中，音高以 cents 計算最接近偵測頻率的那一條弦，並 SHALL 避免因短暫波動而切換目標。

#### Scenario: 最近弦
- **WHEN** 偵測到的音高為 112 Hz 且選取 Guitar Standard
- **THEN** 目標弦為 A2（110 Hz）

#### Scenario: 邊界穩定性
- **WHEN** 偵測到的音高在兩弦中點附近擺動的時間短於切換延遲
- **THEN** 目標弦不會改變
