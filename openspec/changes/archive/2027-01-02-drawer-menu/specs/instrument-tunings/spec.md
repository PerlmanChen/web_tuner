## MODIFIED Requirements

### Requirement: 內建樂器與調弦
系統 SHALL 提供下列內建樂器，每種樂器只有標準調弦，弦依演奏順序列出：
- 小提琴（Violin）：G3 D4 A4 E5
- 中提琴（Viola）：C3 G3 D4 A4
- 大提琴（Cello）：C2 G2 D3 A3
- 吉他（Guitar）：E2 A2 D3 G3 B3 E4
- 烏克麗麗（Ukulele）：G4 C4 E4 A4

沒有儲存資料時，預設樂器 SHALL 為小提琴。系統 SHALL NOT 提供調弦選單。

#### Scenario: 樂器清單
- **WHEN** 使用者在設定頁面開啟樂器選單
- **THEN** 依序列出 Violin、Viola、Cello、Guitar 與 Ukulele

#### Scenario: 預設樂器
- **WHEN** 使用者第一次開啟應用程式，且沒有儲存資料
- **THEN** 選取 Violin，弦清單為 G3 D4 A4 E5

#### Scenario: 吉他調弦
- **WHEN** 使用者選擇 Guitar
- **THEN** 弦清單為 E2 A2 D3 G3 B3 E4，且畫面上沒有調弦選單

#### Scenario: 烏克麗麗 re-entrant 順序
- **WHEN** 使用者選擇 Ukulele
- **THEN** 弦以 G4 C4 E4 A4 的順序顯示，即使 G4 高於 C4

### Requirement: 持久化
系統 SHALL 將最後選取的樂器、參考音高、語言與 side menu 收合狀態，連同 schema 版本一併存入裝置的 local storage。系統 SHALL 能讀取舊版儲存的資料：其中的自訂調弦 SHALL 被忽略，非標準調弦的選擇 SHALL 退回該樂器的標準調弦，參考音高與語言 SHALL 照常套用。

#### Scenario: 重新載入
- **WHEN** 使用者選擇 Cello 後重新載入應用程式
- **THEN** 再次選取 Cello

#### Scenario: 舊版資料的替代調弦
- **WHEN** 儲存資料選取 Guitar Drop D，參考音高為 432 Hz
- **THEN** 載入後選取 Guitar 標準調弦，參考音高為 432 Hz

#### Scenario: 舊版資料的自訂調弦
- **WHEN** 儲存資料含有自訂調弦，且目前選取其中一個自訂調弦
- **THEN** 載入後選取該樂器的標準調弦，且不顯示任何自訂調弦

#### Scenario: 儲存資料損毀
- **WHEN** 儲存的資料無法解析，或 schema 版本未知
- **THEN** 系統退回預設值且不會崩潰，並在使用者儲存變更之前不覆寫無法讀取的資料

#### Scenario: Storage 無法使用
- **WHEN** local storage 無法使用
- **THEN** 應用程式在該 session 內以記憶體狀態運作

## REMOVED Requirements

### Requirement: 自訂調弦
**Reason**: 主畫面簡化，只保留標準調弦；自訂調弦的編輯介面使用率低，且讓設定變得複雜。
**Migration**: 已儲存的自訂調弦不再顯示，載入時退回該樂器的標準調弦；使用者需要時可改用手動目標弦，或等之後的 change 重新評估。

### Requirement: 自訂調弦管理
**Reason**: 自訂調弦已移除，重新命名、刪除與「複製為自訂調弦」隨之移除。
**Migration**: 無需操作；舊資料中的自訂調弦會被忽略。
