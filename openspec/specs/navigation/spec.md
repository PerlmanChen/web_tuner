# navigation Specification

## Purpose
定義應用程式的功能選單與頁面切換：小螢幕的全頁選單、桌機的 side menu 與收合、目前功能的標示、「即將推出」頁面與設定頁面，以及相關的鍵盤與焦點行為。

## Requirements

### Requirement: 選單項目
系統 SHALL 提供功能選單，項目依序為：調音、節拍器、音階、和弦、設定。每個項目 SHALL 同時有圖示與文字名稱，項目右側 SHALL NOT 顯示 › 之類的箭頭。應用程式載入時 SHALL 顯示調音頁面。

#### Scenario: 項目順序
- **WHEN** 使用者開啟選單
- **THEN** 項目依序為調音、節拍器、音階、和弦、設定

#### Scenario: 沒有箭頭
- **WHEN** 選單顯示時
- **THEN** 任何項目都不包含 › 字元或箭頭圖示

#### Scenario: 預設頁面
- **WHEN** 應用程式載入
- **THEN** 顯示調音頁面，且選單中的調音項目為目前功能

### Requirement: 小螢幕全頁選單
視窗寬度小於 900 px 時，系統 SHALL 在每個頁面的左上角顯示選單按鈕（☰）。點按後 SHALL 以覆蓋整個視窗的全頁畫面顯示選單，並提供關閉按鈕。使用者選擇項目後，系統 SHALL 關閉選單並切換到該功能的頁面，該頁面左上角 SHALL 再次顯示 ☰。選單開啟時，背後的頁面 SHALL NOT 可被操作或聚焦。

#### Scenario: 開啟選單
- **WHEN** 視窗為 360 × 640 px，使用者點按 ☰
- **THEN** 選單覆蓋整個視窗，且背後的頁面不可操作

#### Scenario: 選擇項目
- **WHEN** 全頁選單開啟時，使用者點按「設定」
- **THEN** 選單關閉，顯示設定頁面，且左上角顯示 ☰

#### Scenario: 每頁都有選單按鈕
- **WHEN** 視窗寬度小於 900 px，使用者依序切換到調音、節拍器、音階、和弦與設定頁面
- **THEN** 每個頁面的左上角都顯示 ☰

#### Scenario: 關閉而不切換
- **WHEN** 全頁選單開啟時，使用者點按關閉按鈕
- **THEN** 選單關閉，仍顯示原本的頁面

### Requirement: 目前功能標示
選單 SHALL 標示目前使用的功能：以 `aria-current="page"` 標記，並以不只依賴顏色的視覺差異（例如外框或側邊指示條）呈現。每次開啟小螢幕選單時，焦點 SHALL 落在目前功能的項目上。

#### Scenario: 開啟時標示目前功能
- **WHEN** 使用者在設定頁面點按 ☰
- **THEN** 設定項目帶有 `aria-current="page"`、具有非顏色的視覺標示並取得焦點，其他項目都沒有 `aria-current`

#### Scenario: 切換後標示跟著移動
- **WHEN** 使用者從調音切換到和弦，再次開啟選單
- **THEN** 和弦項目被標示，調音項目不再被標示

### Requirement: 桌機 side menu
視窗寬度大於或等於 900 px 時，系統 SHALL 在左側固定顯示寬 260 px 的 side menu，右側內容區顯示目前功能的頁面。點選項目 SHALL 只切換內容區，side menu 保持顯示。桌機版面 SHALL NOT 顯示 ☰ 或全頁選單，side menu SHALL NOT 以 modal dialog 呈現。

#### Scenario: 桌機版面
- **WHEN** 視窗為 1280 × 800 px
- **THEN** 左側顯示寬 260 px 的 side menu，不顯示 ☰，調音頁面顯示在右側

#### Scenario: 桌機切換頁面
- **WHEN** 桌機使用者點選 side menu 的「設定」
- **THEN** 右側顯示設定頁面，side menu 仍然顯示且設定項目被標示

#### Scenario: 跨越斷點
- **WHEN** 小螢幕全頁選單開啟時，視窗寬度變為 900 px 以上
- **THEN** 全頁選單關閉，改為顯示 side menu，目前頁面不變

### Requirement: Side menu 收合
桌機 side menu SHALL 提供收合按鈕。收合後 side menu 寬度 SHALL 為 72 px，只顯示圖示；項目文字 SHALL 在畫面上隱藏但保留為 accessible name，且滑鼠停在圖示上時 SHALL 顯示項目名稱。收合按鈕 SHALL 以 `aria-expanded` 反映狀態。收合狀態 SHALL 存在裝置上，重新載入後維持。

#### Scenario: 收合
- **WHEN** 桌機使用者按下收合按鈕
- **THEN** side menu 寬度變為 72 px，只顯示圖示，且每個項目的 accessible name 仍是項目名稱

#### Scenario: 收合時的提示
- **WHEN** side menu 收合時，滑鼠停在設定圖示上
- **THEN** 顯示「設定」的提示文字

#### Scenario: 展開
- **WHEN** side menu 收合時，使用者按下展開按鈕
- **THEN** side menu 恢復為 260 px 並顯示項目文字

#### Scenario: 記住收合狀態
- **WHEN** 使用者收合 side menu 後重新載入應用程式
- **THEN** side menu 仍為收合狀態

### Requirement: 「即將推出」頁面
節拍器、音階與和弦頁面 SHALL 只顯示頁面標題與「即將推出」說明，SHALL NOT 提供其他操作控制項。

#### Scenario: 節拍器
- **WHEN** 使用者選擇節拍器
- **THEN** 頁面顯示「節拍器」標題與「即將推出」說明，沒有其他控制項

#### Scenario: 音階與和弦
- **WHEN** 使用者選擇音階或和弦
- **THEN** 頁面顯示對應標題與「即將推出」說明，沒有其他控制項

### Requirement: 設定頁面
設定頁面 SHALL 提供樂器選擇、參考音高設定與語言切換。調音頁面的樂器摘要 SHALL 顯示目前樂器與其各弦音名，點按後 SHALL 切換到設定頁面。語言切換 SHALL 只出現在設定頁面。

#### Scenario: 設定頁面內容
- **WHEN** 使用者開啟設定頁面
- **THEN** 頁面有樂器選單、參考音高控制與語言切換

#### Scenario: 從樂器摘要開啟設定
- **WHEN** 使用者在調音頁面點按樂器摘要
- **THEN** 切換到設定頁面，且選單的設定項目被標示

#### Scenario: 變更樂器後回到調音
- **WHEN** 使用者在設定頁面把樂器改為 Cello，再切換到調音頁面
- **THEN** 樂器摘要顯示 Cello，弦清單為 C2 G2 D3 A3

#### Scenario: 調音頁面沒有語言切換
- **WHEN** 使用者檢視調音頁面
- **THEN** 頁面上沒有語言切換控制項

### Requirement: 選單的鍵盤與焦點
小螢幕全頁選單開啟時，Tab 與 Shift+Tab SHALL 只在選單內循環，按下 Esc SHALL 關閉選單並把焦點還給開啟它的 ☰。切換頁面後（小螢幕或桌機），焦點 SHALL 移到新頁面的標題，讓螢幕閱讀器讀出目前頁面。

#### Scenario: Esc 關閉
- **WHEN** 全頁選單開啟時，使用者按下 Esc
- **THEN** 選單關閉，焦點回到 ☰，頁面不變

#### Scenario: 焦點限制在選單內
- **WHEN** 全頁選單開啟時，使用者在最後一個可聚焦元素按 Tab
- **THEN** 焦點移到選單內第一個可聚焦元素

#### Scenario: 換頁後焦點
- **WHEN** 使用者從選單選擇音階
- **THEN** 焦點落在音階頁面的標題

### Requirement: 離開調音頁面時停止聆聽
使用者在聆聽中切換到調音以外的頁面時，系統 SHALL 停止聆聽並釋放麥克風與 wake lock；回到調音頁面時 SHALL NOT 自動重新開始聆聽。

#### Scenario: 聆聽中切換頁面
- **WHEN** 調音頁面正在聆聽，使用者切換到設定頁面
- **THEN** 麥克風擷取停止，wake lock 被釋放

#### Scenario: 回到調音頁面
- **WHEN** 因切換頁面而停止聆聽後，使用者回到調音頁面
- **THEN** 顯示未聆聽狀態，需要使用者再次按下開始
