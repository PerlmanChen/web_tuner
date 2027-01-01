/**
 * spec Scenario 與驗證方式的對照表。
 * - tests：自動化測試標題（unit / e2e / PWA），必須與實際標題一字不差。
 * - scripts：以指令驗證（CI 也會跑）。
 * - manual：只能實機驗證的項目，對應 tasks.md 的 9.2。
 * coverage.test.ts 會檢查每個 Scenario 都有對應，且 tests 指到的標題真的存在。
 */
export type Coverage = { tests?: string[]; scripts?: string[]; manual?: string }

export const SCENARIO_COVERAGE: Record<string, Coverage> = {
  // deployment
  'deployment | 適用 GitHub Pages 的靜態建置 | 子路徑資產': {
    tests: ['CI 會執行 SBOM 檢查與子路徑驗證'],
    scripts: ['BASE_PATH=/tuner/ pnpm build && pnpm verify:base'],
  },
  'deployment | 適用 GitHub Pages 的靜態建置 | 不依賴伺服器': {
    tests: ['註冊 service worker 後可離線重新載入並正常調音'],
    scripts: ['BASE_PATH=/tuner/ pnpm test:pwa（以 vite preview 靜態伺服）'],
  },
  'deployment | 自動化部署 | Pipeline 全數通過': {
    tests: ['verify job 依序執行 lint、typecheck、測試與 build', '部署 job 需要 verify 成功', '只在 push 到預設 branch 時部署'],
  },
  'deployment | 自動化部署 | 檢查失敗': {
    tests: ['檢查失敗時不會上傳 Pages artifact'],
  },
  'deployment | 供應鏈檢查 | 黑名單相依': {
    tests: ['黑名單套件 %s 會被擋下', '同時回報多個命中項目', '失敗時列出命中項目與 FAIL'],
    scripts: ['pnpm run sbom:verify'],
  },
  'deployment | 供應鏈檢查 | 已核准的例外': {
    tests: ['已核准的 Vite 生態系不算違規，並列在例外清單', 'CI 會執行 SBOM 檢查與子路徑驗證'],
  },

  // i18n
  'i18n | 支援的語言 | 預設': {
    tests: ['不支援的瀏覽器語言預設顯示英文', '%j 對應到 %s'],
  },
  'i18n | 支援的語言 | 中文瀏覽器': {
    tests: ['zh-TW 瀏覽器首次造訪顯示繁體中文', 'zh-TW 瀏覽器首次造訪就是繁體中文', '判斷單一語言標籤'],
  },
  'i18n | 支援的語言 | 簡體中文瀏覽器': {
    tests: ['zh-CN 瀏覽器顯示英文'],
  },
  'i18n | 手動切換語言 | 切換': {
    tests: ['切換後所有文字立即變更，不需重新載入', '選擇會在重新載入後保留', '切換成繁體中文會立即改變介面並在重新載入後保留'],
  },
  'i18n | 完整翻譯 | 缺少 key': {
    tests: ['繁體中文缺少 key 時退回英文', '兩份語系檔都沒有時退回 key'],
  },
  'i18n | 完整翻譯 | Key 對等': {
    tests: ['英文與繁體中文的 key 一致', '翻譯所有內建樂器與調弦名稱', '兩種語言的 placeholder 一致', '不翻譯自訂調弦名稱'],
  },
  'i18n | 文件語言 | 語言變更': {
    tests: ['同步更新 <html lang>', '立即切換、更新 <html lang> 並在重新載入後保留'],
  },

  // instrument-tunings
  'instrument-tunings | 內建樂器與調弦 | 樂器清單': {
    tests: ['列出 Violin、Viola、Cello、Guitar 與 Ukulele', '列出五種樂器'],
  },
  'instrument-tunings | 內建樂器與調弦 | 吉他調弦': {
    tests: ['提供五種吉他調弦', '選擇 Guitar 時提供五種調弦'],
  },
  'instrument-tunings | 內建樂器與調弦 | 烏克麗麗 re-entrant 順序': {
    tests: ['維持烏克麗麗 re-entrant 順序 G4 C4 E4 A4', '烏克麗麗以 G4 C4 E4 A4 的順序顯示'],
  },
  'instrument-tunings | 自訂調弦 | 建立自訂調弦': {
    tests: [
      '建立第 6 弦為 C2 的吉他調弦，列出並選取',
      '把第 1 條弦改成 C2 存檔後，調弦清單出現該調弦且被選取',
      '從內建調弦複製並把第 1 條弦改成 C2',
    ],
  },
  'instrument-tunings | 自訂調弦 | 允許非遞增順序': {
    tests: ['接受非遞增順序並維持輸入順序'],
  },
  'instrument-tunings | 自訂調弦 | 無效音高': {
    tests: [
      '拒絕超出 16-4200 Hz 的音高並指出是哪條弦',
      '音高超出 16-4200 Hz 時拒絕並顯示驗證訊息',
      '音高超出範圍時拒絕並顯示訊息',
      '接受 16 Hz 到 4200 Hz，超出則拒絕',
    ],
  },
  'instrument-tunings | 自訂調弦管理 | 刪除自訂調弦': {
    tests: ['刪除選取中的自訂調弦並改選 Standard', '刪除選取中的自訂調弦後改選 Standard', '刪除確認可取消'],
  },
  'instrument-tunings | 自訂調弦管理 | 內建調弦受保護': {
    tests: [
      '內建調弦只提供「複製為自訂調弦」，沒有重新命名與刪除',
      '拒絕刪除內建調弦',
      '不能更新內建調弦或其他樂器的調弦',
      '不重新命名內建調弦，也不接受空名稱',
    ],
  },
  'instrument-tunings | 持久化 | 重新載入': {
    tests: ['重新載入後還原選取的樂器與調弦', '切換調弦會更新弦清單並在重新載入後保留', '自訂調弦在重新載入後仍可選取'],
  },
  'instrument-tunings | 持久化 | 儲存資料損毀': {
    tests: ['%s 時退回預設值且載入時不覆寫', '沒有變更就不儲存，保留損毀的資料', '設定損毀或 storage 無法使用時顯示提醒'],
  },
  'instrument-tunings | 持久化 | Storage 無法使用': {
    tests: ['localStorage 丟例外時改用記憶體', '沒有可用 storage 時改用記憶體', '寫入失敗時改用記憶體'],
  },
  'instrument-tunings | 最近弦偵測 | 最近弦': {
    tests: ['Guitar Standard 下 112 Hz 選到 A2', '自動選弦會標示最接近的弦', 'Instrument 模式標示最近的弦並以它為基準'],
  },
  'instrument-tunings | 最近弦偵測 | 邊界穩定性': {
    tests: ['音高在中點附近擺動時不切換', '少於 SWITCH_FRAMES 個 frame 不切換', '明顯更近的弦連續 SWITCH_FRAMES 個 frame 後切換'],
  },

  // pitch-detection
  'pitch-detection | 由使用者手勢啟動麥克風擷取 | 要求啟動': {
    tests: [
      '按下 Start 並取得權限後開始聆聽，之後可停止',
      'Start 以原始音訊 constraints 開始聆聽，Stop 結束',
      '要求音訊時關閉 echo cancellation、noise suppression 與 AGC',
    ],
  },
  'pitch-detection | 由使用者手勢啟動麥克風擷取 | 權限被拒': {
    tests: ['顯示在地化的權限錯誤與重試', '權限被拒顯示錯誤與重試', '%s 對應到 %s', '以繁體中文顯示權限錯誤'],
  },
  'pitch-detection | 由使用者手勢啟動麥克風擷取 | 沒有可用麥克風': {
    tests: ['沒有麥克風時不進入聆聽狀態', '沒有麥克風時顯示錯誤並維持閒置', 'stream 沒有音訊軌時回報 noDevice'],
  },
  'pitch-detection | 由使用者手勢啟動麥克風擷取 | 不自動啟動': {
    tests: ['使用者操作前不要求麥克風', '載入時不要求麥克風'],
  },
  'pitch-detection | 音高估計準確度 | 純音': {
    tests: ['偵測 %f Hz sine 誤差在 1 cent 內', '乾淨音色的 clarity 高於門檻'],
  },
  'pitch-detection | 音高估計準確度 | 基頻偏弱的豐富泛音音色': {
    tests: ['基頻弱於第二泛音時不回報八度錯誤', '偵測類 sawtooth 音色誤差在 1 cent 內'],
  },
  'pitch-detection | 音高估計準確度 | 低音弦範圍': {
    tests: ['在預設 2048 樣本 frame 中偵測 C2（65.41 Hz）', '到 C2 附近用 2048 樣本，更低的調弦則加大'],
  },
  'pitch-detection | 靜音與雜訊處理 | 靜音': {
    tests: ['靜音與極小音量回傳 null', '一開始就靜音時回傳 null', '靜音時顯示閒置讀數'],
  },
  'pitch-detection | 靜音與雜訊處理 | 無音高的雜訊': {
    tests: ['寬頻雜訊回傳 null'],
  },
  'pitch-detection | 頻率轉音名 | 音準正確': {
    tests: ['440 Hz 回報 A4 偏差 0 cents', '330 Hz 對應到 E4', '330 Hz 顯示 E4 與偏差、Hz'],
  },
  'pitch-detection | 頻率轉音名 | 偏高': {
    tests: ['高於 A4 5 cents 時回報 +5 cents', '低於該音時回報負的 cents'],
  },
  'pitch-detection | 頻率轉音名 | 自訂參考音高': {
    tests: ['套用自訂參考音高', '套用參考音高', '預設 440 Hz，可設為 432 Hz 並同時套用到偵測與參考音'],
  },
  'pitch-detection | 顯示平滑 | 穩定音帶有小幅波動': {
    tests: ['±3 cents 抖動下顯示偏差變動不超過 2 cents', '±3 cents 交替變化時同樣維持穩定', '以中位數濾掉單一離群值'],
  },
  'pitch-detection | 偵測範圍隨調弦調整 | 自訂低音調弦': {
    tests: ['低於 C2 的自訂調弦會放寬範圍並加大 frame', '調弦需要更低範圍時加大 analyser frame'],
  },
  'pitch-detection | 參考音播放時暫停 | 音調播放中': {
    tests: ['播放時暫停偵測，淡出後恢復', '播放時暫停偵測，停止後恢復', '播放參考音時暫停偵測，停止後恢復'],
  },

  // pwa
  'pwa | 可安裝 | 符合安裝提示條件': {
    tests: ['manifest 內容符合安裝條件'],
    manual: '以 Chrome 稽核已部署站台的安裝條件（9.2）',
  },
  'pwa | 可安裝 | GitHub Pages 上的正確 scope': {
    tests: ['manifest 內容符合安裝條件'],
    scripts: ['BASE_PATH=/tuner/ pnpm build && pnpm verify:base', 'BASE_PATH=/tuner/ pnpm test:pwa'],
    manual: '於實際 Pages 網址安裝並確認以 standalone 啟動（9.2）',
  },
  'pwa | 離線使用 | 離線重新載入': {
    tests: ['註冊 service worker 後可離線重新載入並正常調音'],
  },
  'pwa | 更新處理 | 有新版本': {
    tests: ['安裝新版 service worker 時顯示提示，且不中斷聆聽', '沒有新版本時不顯示提示'],
  },
  'pwa | 更新處理 | 接受更新': {
    tests: ['按下更新才套用並重新載入', '按下稍後會關閉提示且不套用更新'],
  },
  'pwa | 資料不離開裝置 | 檢視網路請求': {
    tests: ['聆聽期間不發出任何外部請求'],
  },

  // reference-tone
  'reference-tone | 音叉式音調 | 預設音調': {
    tests: ['預設播放目前參考音高下的 A4'],
  },
  'reference-tone | 音叉式音調 | 選擇任意音': {
    tests: ['可選擇任意音，與所選樂器無關', '可選任意音，顯示對應頻率', '播放中改變音名會直接改頻率'],
  },
  'reference-tone | 音叉式音調 | 停止': {
    tests: ['開始與停止都使用 gain ramp', '停止前先淡出'],
  },
  'reference-tone | 無爆音的開始與停止 | 開始與停止': {
    tests: ['以指定頻率播放 sine 並淡入', '停止前先淡出', '開始與停止都使用 gain ramp'],
  },
  'reference-tone | 參考音高設定 | 變更參考音高': {
    tests: [
      '預設 440 Hz，可設為 432 Hz 並同時套用到偵測與參考音',
      '參考音高改成 432 Hz 後同時套用到偵測與參考音',
      '以 1 Hz 為步進、限制在 415-466',
    ],
  },
  'reference-tone | 參考音高設定 | 超出範圍': {
    tests: ['輸入 400 Hz 會被夾到 415 Hz 並告知使用者', '超過上限會被夾到 466 Hz'],
  },
  'reference-tone | 參考音高設定 | 重設': {
    tests: ['按 Reset 會回到 440 Hz'],
  },
  'reference-tone | 由使用者手勢播放音調 | iOS Safari': {
    tests: ['以指定頻率播放 sine 並淡入'],
    manual: 'iOS Safari 實機點按 Play 確認有聲音（9.2）',
  },

  // tuner-ui
  'tuner-ui | 調音模式 | 半音階': {
    tests: ['Chromatic 模式回報最近的音與偏差', 'Chromatic 模式不顯示樂器控制項', '預設為 Chromatic 模式，不顯示樂器控制項，改以最近的音為基準'],
  },
  'tuner-ui | 調音模式 | 樂器模式、自動目標': {
    tests: ['Instrument 模式以目標弦為基準顯示偏差', '自動選弦會標示最接近的弦', '自動模式下標示偵測到的目標弦'],
  },
  'tuner-ui | 調音模式 | 樂器模式、手動目標': {
    tests: ['手動選弦時不論哪條最近都以該弦為基準', '手動選弦後不論哪條最近都以該弦為基準', '手動選弦後以該弦為基準，按 Auto 可還原', '按 Auto 回到自動選弦'],
  },
  'tuner-ui | 調音指示器 | 偏低': {
    tests: ['-20 cents 時指針在偏低側並顯示「調高」文字提示', '偏低 20 cents 時指針在偏低側並顯示「調高」', '顯示音名、Hz、cents 與目標'],
  },
  'tuner-ui | 調音指示器 | 超出指示器範圍': {
    tests: ['超過 ±50 cents 時指針停在端點', '-50..+50 cents 對應 -60..+60 度，超出則停在端點'],
  },
  'tuner-ui | 準確回饋 | 達到準確': {
    tests: [
      '偏差在 ±5 cents 內維持 500 ms 後回報準確',
      '準確時音名與指針為綠色且指針加粗，畫面上不顯示準確文字',
      '穩定的準確音顯示綠色與加粗指針',
    ],
  },
  'tuner-ui | 準確回饋 | 短暫經過': {
    tests: ['短暫經過不回報準確', '±5 cents 內但未滿維持時間時維持紅色且不顯示方向提示', '尚未進入準確時，介於 ±5 與 ±8 之間會重新計時'],
  },
  'tuner-ui | 準確回饋 | 偏離': {
    tests: ['已準確時偏差超過 ±8 cents 立即清除', '目標改變時重置準確狀態', '有音高但未準確時為紅色', '偏離超過 ±8 cents 後改回紅色'],
  },
  'tuner-ui | 準確回饋 | 邊界遲滯': {
    tests: ['已準確時偏差介於 ±5 與 ±8 cents 之間維持準確', '準確後偏差在 ±5 與 ±8 之間維持綠色'],
  },
  'tuner-ui | 準確回饋 | 離開後重新進入': {
    tests: ['離開後回到 ±5 與 ±8 之間不會重新進入，要回到 ±5 內再維持 500 ms'],
  },
  'tuner-ui | 準確回饋 | 沒有音高': {
    tests: ['沒有音高時不顯示紅色或綠色', '沒有音高為灰色、準確為綠色、其他為紅色', '靜音時顯示閒置讀數'],
  },
  'tuner-ui | 準確回饋 | 不顯示準確文字': {
    tests: ['準確時音名與指針為綠色且指針加粗，畫面上不顯示準確文字', '準確狀態仍由螢幕閱讀器的 live 文字讀出'],
  },
  'tuner-ui | 響應式版面 | 手機直向': {
    tests: ['360 px 寬不需水平捲動就能操作所有控制項', '觸控目標至少 44 px', '手機橫向仍可操作且無水平捲動'],
  },
  'tuner-ui | 響應式版面 | 平板橫向': {
    tests: ['平板橫向 1024x768 可同時看到儀表與弦清單，不需垂直捲動', '平板直向 768x1024 無水平捲動', '桌機寬螢幕版面'],
  },
  'tuner-ui | 無障礙基本要求 | 鍵盤': {
    tests: ['以鍵盤可操作 Start/Stop、模式、樂器、調弦與琴弦', '聚焦時有可見的外框', 'live 文字區每個間隔最多更新一次'],
  },
  'tuner-ui | 聆聽時螢幕保持喚醒 | 支援': {
    tests: ['支援時在啟用期間取得 wake lock，停用時釋放', '支援時於聆聽期間保持喚醒，停止後釋放'],
  },
  'tuner-ui | 聆聽時螢幕保持喚醒 | 不支援': {
    tests: ['瀏覽器不支援時不丟錯', '不支援時聆聽照常運作且沒有錯誤'],
  },
}
