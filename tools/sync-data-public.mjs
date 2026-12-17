import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'src', 'data')
const out = path.join(root, 'public', 'data')
const files = ['idioms.txt', 'polyphones.json', 'verse-pool.json', 'verse-readings.json', 'verse-source-fixes.json']

fs.mkdirSync(out, { recursive: true })
for (const file of files) {
  fs.copyFileSync(path.join(src, file), path.join(out, file))
}
console.log(`[handle] 已同步 ${files.length} 个词库文件到 public/data/`)