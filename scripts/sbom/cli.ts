import { readFileSync } from 'node:fs'
import { checkSbom, formatResult, type Sbom } from './check.ts'

/**
 * 讀取 CycloneDX SBOM 並檢查是否含中國來源套件。
 * 用法：pnpm sbom:check <sbom.cdx.json>
 * 命中時以 exit code 1 結束，讓 CI 失敗。
 */
const file = process.argv[2]
if (!file) {
  console.error('用法：pnpm sbom:check <sbom.cdx.json>')
  process.exit(2)
}

const sbom = JSON.parse(readFileSync(file, 'utf8')) as Sbom
const result = checkSbom(sbom)
console.log(formatResult(result))
process.exit(result.pass ? 0 : 1)
