import { checkSbom, componentName, formatResult, type Sbom, type SbomComponent } from './check.ts'

const sbom = (components: SbomComponent[]): Sbom => ({ components })
const pkg = (name: string, extra: Partial<SbomComponent> = {}): SbomComponent => ({
  name,
  version: '1.0.0',
  purl: `pkg:npm/${name}@1.0.0`,
  ...extra,
})

describe('checkSbom', () => {
  it('乾淨的 SBOM 通過檢查', () => {
    const result = checkSbom(sbom([pkg('react'), pkg('workbox-window')]))
    expect(result).toMatchObject({ pass: true, scanned: 2, findings: [] })
  })

  it('空的 SBOM 也算通過', () => {
    expect(checkSbom({}).pass).toBe(true)
  })

  it.each([
    ['antd', 'name:antd'],
    ['echarts', 'name:echarts'],
    ['ahooks', 'name:ahooks'],
    ['cnpm', 'name:cnpm'],
    ['vant', 'name:vant'],
  ])('黑名單套件 %s 會被擋下', (name, rule) => {
    const result = checkSbom(sbom([pkg(name)]))
    expect(result.pass).toBe(false)
    expect(result.findings).toEqual([{ component: `${name}@1.0.0`, rule }])
  })

  it('以 scope 為前綴的黑名單會比對整個 scope', () => {
    const result = checkSbom(sbom([{ ...pkg('icons'), group: '@ant-design' }]))
    expect(result.findings).toEqual([{ component: '@ant-design/icons@1.0.0', rule: 'name:@ant-design/' }])
  })

  it('樣式比對擋下騰訊雲 COS SDK', () => {
    expect(checkSbom(sbom([pkg('cos-js-sdk-v5')])).findings[0]!.rule).toBe('pattern:^cos-.*-sdk-v5$')
  })

  it('名稱相近但不相同的套件不會誤判', () => {
    const result = checkSbom(sbom([pkg('santander-ui'), pkg('umi-helpers'), pkg('eggplant'), pkg('dvault')]))
    expect(result).toMatchObject({ pass: true, findings: [] })
  })

  it('禁用 host 出現在 externalReferences 時會被擋下', () => {
    const result = checkSbom(
      sbom([pkg('some-lib', { externalReferences: [{ url: 'https://gitee.com/acme/some-lib', type: 'vcs' }] })]),
    )
    expect(result.findings).toEqual([{ component: 'some-lib@1.0.0', rule: 'host:gitee.com' }])
  })

  it('禁用 registry 出現在 purl 時會被擋下', () => {
    const result = checkSbom(sbom([{ ...pkg('x'), purl: 'pkg:npm/x@1.0.0?repository_url=https://registry.npmmirror.com' }]))
    expect(result.findings[0]!.rule).toBe('host:npmmirror.com')
  })

  it.each([
    ['publisher', { publisher: 'Alibaba Group' }],
    ['author', { author: 'ByteDance Inc.' }],
    ['supplier', { supplier: { name: 'Tencent' } }],
    ['supplier url', { supplier: { name: 'x', url: ['https://cloud.baidu.com'] } }],
  ])('中國公司出現在 %s 時會被擋下', (_, extra) => {
    const result = checkSbom(sbom([pkg('mystery-lib', extra)]))
    expect(result.pass).toBe(false)
    expect(result.findings[0]!.rule).toMatch(/^(org|host):/)
  })

  it('組織名稱比對有邊界，不會把 santander 當成 san', () => {
    expect(checkSbom(sbom([pkg('bank-ui', { publisher: 'Santander' })])).pass).toBe(true)
  })

  it('已核准的 Vite 生態系不算違規，並列在例外清單', () => {
    const result = checkSbom(
      sbom([pkg('vite'), pkg('vitest'), pkg('vite-plugin-pwa'), { ...pkg('plugin-react'), group: '@vitejs' }]),
    )
    expect(result.pass).toBe(true)
    expect(result.exceptions).toEqual(['vite@1.0.0', 'vitest@1.0.0', 'vite-plugin-pwa@1.0.0', '@vitejs/plugin-react@1.0.0'])
  })

  it('同時回報多個命中項目', () => {
    const result = checkSbom(sbom([pkg('react'), pkg('antd'), pkg('echarts')]))
    expect(result.findings.map((f) => f.component)).toEqual(['antd@1.0.0', 'echarts@1.0.0'])
  })

  it('沒有名稱的元件會被略過', () => {
    expect(checkSbom(sbom([{ version: '1.0.0' }])).pass).toBe(true)
  })
})

describe('componentName', () => {
  it('組回 npm scope', () => {
    expect(componentName({ name: 'icons', group: '@ant-design' })).toBe('@ant-design/icons')
    expect(componentName({ name: 'react' })).toBe('react')
    expect(componentName({ name: 'lib', group: 'org' })).toBe('org/lib')
  })
})

describe('formatResult', () => {
  it('通過時輸出 PASS 與例外清單', () => {
    const text = formatResult(checkSbom(sbom([pkg('react'), pkg('vite')])))
    expect(text).toContain('掃描元件：2 個')
    expect(text).toContain('已核准例外：vite@1.0.0')
    expect(text).toContain('SBOM China-origin check: PASS')
  })

  it('失敗時列出命中項目與 FAIL', () => {
    const text = formatResult(checkSbom(sbom([pkg('antd')])))
    expect(text).toContain('antd@1.0.0（name:antd）')
    expect(text).toContain('SBOM China-origin check: FAIL')
    expect(text).toContain('已核准例外：無')
  })
})
