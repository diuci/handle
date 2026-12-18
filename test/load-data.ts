import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyWordData } from '../src/logic/data'

let loaded = false

/** 单元测试环境：直接从 src/data 读入词库，和浏览器 hydrateData 同一入口。 */
export function ensureTestData() {
  if (loaded)
    return
  const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data')
  const read = (name: string) => readFileSync(path.join(dataDir, name), 'utf8')
  applyWordData({
    idioms: read('idioms.txt').split('\n').map(i => i.trim()).filter(Boolean),
    polyphones: JSON.parse(read('polyphones.json')),
    versePool: JSON.parse(read('verse-pool.json')),
    verseReadings: JSON.parse(read('verse-readings.json')),
    verseSourceFixes: JSON.parse(read('verse-source-fixes.json')),
  })
  loaded = true
}