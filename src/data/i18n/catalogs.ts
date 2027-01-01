import type { Lang } from '../storage'

export const en = {
  'app.title': 'Tuner',

  'language.label': 'Language',
  'language.en': 'English',
  'language.zh-Hant': '繁體中文',

  'control.start': 'Start',
  'control.stop': 'Stop',
  'status.idle': 'Press Start, then play a note',
  'status.starting': 'Starting microphone…',
  'status.listening': 'Listening',
  'status.noPitch': 'Play a note',

  'error.permissionDenied': 'Microphone access is required. Allow it in your browser settings and try again.',
  'error.noDevice': 'No microphone was found. Connect one and try again.',
  'error.unsupported': 'This browser does not support microphone input. Try a current version of Chrome, Safari or Firefox.',
  'error.unknown': 'The microphone could not be started. Please try again.',
  'action.retry': 'Try again',

  'readout.hz': '{hz} Hz',
  'readout.cents': '{cents} cents',
  'readout.target': 'Target {note}',
  'readout.live': '{note}, {cents} cents, {cue}',
  'cue.tuneUp': 'Tune up',
  'cue.tuneDown': 'Tune down',
  'cue.inTune': 'In tune',
  'gauge.label': 'Tuning offset',
  'gauge.flat': 'Flat',
  'gauge.sharp': 'Sharp',

  'mode.label': 'Mode',
  'mode.chromatic': 'Chromatic',
  'mode.instrument': 'Instrument',

  'instrument.label': 'Instrument',
  'instrument.violin': 'Violin',
  'instrument.viola': 'Viola',
  'instrument.cello': 'Cello',
  'instrument.guitar': 'Guitar',
  'instrument.ukulele': 'Ukulele',

  'tuning.label': 'Tuning',
  'tuning.builtIn': 'Presets',
  'tuning.custom': 'Custom',
  'tuning.standard': 'Standard',
  'tuning.dropD': 'Drop D',
  'tuning.dadgad': 'DADGAD',
  'tuning.openG': 'Open G',
  'tuning.halfStepDown': 'Half-step down',
  'tuning.baritone': 'Baritone',

  'strings.label': 'Strings',
  'strings.auto': 'Auto',
  'strings.autoHint': 'Detect the string automatically',
  'strings.select': 'Tune string {note}',

  'custom.copy': 'Copy as custom',
  'custom.edit': 'Edit',
  'custom.rename': 'Rename',
  'custom.delete': 'Delete',
  'custom.deleteConfirm': 'Delete the tuning “{name}”?',
  'custom.editorTitle': 'Custom tuning',
  'custom.name': 'Name',
  'custom.string': 'String {n}',
  'custom.save': 'Save',
  'custom.cancel': 'Cancel',
  'custom.error.nameRequired': 'Enter a name.',
  'custom.error.nameTooLong': 'The name is too long (max {max} characters).',
  'custom.error.invalidNote': 'String {n}: enter a note such as E2 or C#3.',
  'custom.error.pitchOutOfRange': 'String {n}: the pitch must be between 16 Hz and 4200 Hz.',
  'custom.error.generic': 'The tuning could not be saved.',

  'tone.title': 'Reference tone',
  'tone.note': 'Note',
  'tone.octave': 'Octave',
  'tone.play': 'Play',
  'tone.stop': 'Stop tone',
  'tone.detectionPaused': 'Detection is paused while the tone plays.',

  'refPitch.label': 'Reference pitch A4 (Hz)',
  'refPitch.reset': 'Reset',
  'refPitch.clamped': 'The reference pitch must be between {min} and {max} Hz. It was set to {value} Hz.',

  'update.available': 'A new version is available.',
  'update.reload': 'Update',
  'update.dismiss': 'Later',

  'storage.corrupt': 'Saved settings could not be read, so defaults are used. They will be replaced when you change a setting.',
  'storage.unavailable': 'Settings cannot be saved on this device and will reset when you close the app.',

  'settings.title': 'Settings',
} as const

export type MessageKey = keyof typeof en
export type Catalog = Partial<Record<MessageKey, string>>

export const zhHant: Catalog = {
  'app.title': '調音器',

  'language.label': '語言',
  'language.en': 'English',
  'language.zh-Hant': '繁體中文',

  'control.start': '開始',
  'control.stop': '停止',
  'status.idle': '按下「開始」，然後彈奏一個音',
  'status.starting': '正在啟動麥克風…',
  'status.listening': '聆聽中',
  'status.noPitch': '請彈奏一個音',

  'error.permissionDenied': '需要麥克風權限。請在瀏覽器設定中允許後再試一次。',
  'error.noDevice': '找不到麥克風。請連接麥克風後再試一次。',
  'error.unsupported': '此瀏覽器不支援麥克風輸入。請改用新版 Chrome、Safari 或 Firefox。',
  'error.unknown': '無法啟動麥克風，請再試一次。',
  'action.retry': '重試',

  'readout.hz': '{hz} Hz',
  'readout.cents': '{cents} cents',
  'readout.target': '目標 {note}',
  'readout.live': '{note}，{cents} cents，{cue}',
  'cue.tuneUp': '調高',
  'cue.tuneDown': '調低',
  'cue.inTune': '音準正確',
  'gauge.label': '音準偏差',
  'gauge.flat': '偏低',
  'gauge.sharp': '偏高',

  'mode.label': '模式',
  'mode.chromatic': '半音階',
  'mode.instrument': '樂器',

  'instrument.label': '樂器',
  'instrument.violin': '小提琴',
  'instrument.viola': '中提琴',
  'instrument.cello': '大提琴',
  'instrument.guitar': '吉他',
  'instrument.ukulele': '烏克麗麗',

  'tuning.label': '調弦',
  'tuning.builtIn': '內建',
  'tuning.custom': '自訂',
  'tuning.standard': '標準',
  'tuning.dropD': 'Drop D',
  'tuning.dadgad': 'DADGAD',
  'tuning.openG': 'Open G',
  'tuning.halfStepDown': '降半音',
  'tuning.baritone': '上低音',

  'strings.label': '琴弦',
  'strings.auto': '自動',
  'strings.autoHint': '自動偵測琴弦',
  'strings.select': '調 {note} 弦',

  'custom.copy': '複製為自訂調弦',
  'custom.edit': '編輯',
  'custom.rename': '重新命名',
  'custom.delete': '刪除',
  'custom.deleteConfirm': '要刪除調弦「{name}」嗎？',
  'custom.editorTitle': '自訂調弦',
  'custom.name': '名稱',
  'custom.string': '第 {n} 弦',
  'custom.save': '儲存',
  'custom.cancel': '取消',
  'custom.error.nameRequired': '請輸入名稱。',
  'custom.error.nameTooLong': '名稱太長（最多 {max} 個字元）。',
  'custom.error.invalidNote': '第 {n} 弦：請輸入音名，例如 E2 或 C#3。',
  'custom.error.pitchOutOfRange': '第 {n} 弦：音高必須介於 16 Hz 到 4200 Hz。',
  'custom.error.generic': '無法儲存這個調弦。',

  'tone.title': '參考音',
  'tone.note': '音名',
  'tone.octave': '八度',
  'tone.play': '播放',
  'tone.stop': '停止參考音',
  'tone.detectionPaused': '播放參考音時暫停偵測。',

  'refPitch.label': '參考音高 A4（Hz）',
  'refPitch.reset': '重設',
  'refPitch.clamped': '參考音高必須介於 {min} 到 {max} Hz，已設為 {value} Hz。',

  'update.available': '有新版本可用。',
  'update.reload': '更新',
  'update.dismiss': '稍後',

  'storage.corrupt': '無法讀取已儲存的設定，目前使用預設值。你變更任何設定時會覆寫舊資料。',
  'storage.unavailable': '此裝置無法儲存設定，關閉 App 後會重設。',

  'settings.title': '設定',
}

export const CATALOGS: Record<Lang, Catalog> = { en, 'zh-Hant': zhHant }
