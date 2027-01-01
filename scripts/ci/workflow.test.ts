import { readFileSync } from 'node:fs'

/**
 * 以字串檢查 workflow，不引入 YAML 套件。
 * 驗證的是「檢查未通過就不發佈」這項規格，不是 YAML 語法本身。
 */
const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8')

const stepOrder = (...needles: string[]) => needles.map((needle) => workflow.indexOf(needle))

describe('部署 workflow', () => {
  it('verify job 依序執行 lint、typecheck、測試與 build', () => {
    const [lint, typecheck, test, build] = stepOrder(
      'run: pnpm lint',
      'run: pnpm typecheck',
      'run: pnpm test:coverage',
      'pnpm build',
    )
    expect(lint).toBeGreaterThan(0)
    expect(typecheck).toBeGreaterThan(lint!)
    expect(test).toBeGreaterThan(typecheck!)
    expect(build).toBeGreaterThan(test!)
  })

  it('CI 會執行 SBOM 檢查與子路徑驗證', () => {
    expect(workflow).toContain('pnpm run sbom:verify')
    expect(workflow).toContain('node scripts/verify-base-path.mjs')
    expect(workflow).toContain('BASE_PATH="/${{ github.event.repository.name }}/"')
  })

  it('CI 會跑 e2e 與 PWA 測試', () => {
    expect(workflow).toContain('pnpm test:e2e')
    expect(workflow).toContain('pnpm test:pwa')
  })

  it('部署 job 需要 verify 成功', () => {
    const deploy = workflow.slice(workflow.indexOf('  deploy:'))
    expect(deploy).toContain('needs: verify')
    expect(deploy).toContain('actions/deploy-pages')
  })

  it('檢查失敗時不會上傳 Pages artifact', () => {
    // upload-pages-artifact 位於 verify job 內，前面所有步驟失敗就不會執行到它；
    // 且只在預設 branch 的 push 才上傳。
    const upload = workflow.indexOf('actions/upload-pages-artifact')
    expect(upload).toBeGreaterThan(workflow.indexOf('run: pnpm test:coverage'))
    expect(workflow).toContain("if: github.ref_name == github.event.repository.default_branch && github.event_name == 'push'")
  })

  it('只在 push 到預設 branch 時部署', () => {
    expect(workflow).toContain('branches: [master, main]')
    const deploy = workflow.slice(workflow.indexOf('  deploy:'))
    expect(deploy).toContain('github.ref_name == github.event.repository.default_branch')
  })
})
