/**
 * 中國來源套件黑名單與禁用來源。
 * 規則本體見使用者層級的 no-china-packages 規範；這裡只列與 npm 生態相關的部分，
 * 讓 CI 可以在沒有外部檔案的情況下自我檢查。
 */

/** 套件名稱前綴或完整名稱（小寫比對）。 */
export const BLOCKED_PACKAGES: readonly string[] = [
  'antd',
  '@ant-design/',
  '@antv/',
  '@alifd/',
  '@formily/',
  'umi',
  '@umijs/',
  'dva',
  'egg',
  '@eggjs/',
  '@midwayjs/',
  'qiankun',
  'ahooks',
  'ali-oss',
  '@alicloud/',
  '@alipay/',
  'element-ui',
  'element-plus',
  'echarts',
  'zrender',
  '@arco-design/',
  '@douyinfe/',
  '@bytedance/',
  '@volcengine/',
  'tdesign-',
  '@tencentcloud/',
  '@cloudbase/',
  '@tarojs/',
  '@nutui/',
  'vant',
  '@vant/',
  '@dcloudio/',
  '@baidu/',
  'san',
  '@huaweicloud/',
  'iview',
  'view-ui-plus',
  'layui',
  'cnpm',
]

/** 名稱符合這個樣式者一律視為違規（例如騰訊雲 COS SDK）。 */
export const BLOCKED_PATTERNS: readonly RegExp[] = [/^cos-.*-sdk-v5$/]

/** 禁用的 registry、mirror 與 code host。 */
export const BLOCKED_HOSTS: readonly string[] = [
  'npmmirror.com',
  'registry.npm.taobao.org',
  'aliyun.com',
  'aliyuncs.com',
  'mirrors.cloud.tencent.com',
  'mirrors.tencent.com',
  'tuna.tsinghua.edu.cn',
  'mirrors.ustc.edu.cn',
  'pypi.douban.com',
  'mirrors.bfsu.edu.cn',
  'mirror.sjtu.edu.cn',
  'mirrors.163.com',
  'mirrors.huaweicloud.com',
  'repo.huaweicloud.com',
  'goproxy.cn',
  'goproxy.io',
  'rsproxy.cn',
  'gitee.com',
  'gitcode.com',
  'coding.net',
]

/** 出現在 publisher、supplier 或 repository 中即視為違規的組織名稱。 */
export const BLOCKED_ORGS: readonly string[] = [
  'alibaba',
  'alipay',
  'antgroup',
  'bytedance',
  'volcengine',
  'tencent',
  'baidu',
  'huawei',
  'xiaomi',
  'meituan',
  'didiglobal',
  'netease',
  'bilibili',
  'kuaishou',
  'openmmlab',
  'zhipu',
  'deepseek',
  'moonshot',
]

/**
 * 使用者已核准的例外：Vite 生態系。
 * 這些套件無法確認維護者所在地，但經明確同意後接受；其餘套件仍須通過檢查。
 */
export const APPROVED_EXCEPTIONS: readonly string[] = [
  'vite',
  'vite-plugin-pwa',
  'vitest',
  '@vitejs/plugin-react',
  '@vitest/coverage-v8',
]
