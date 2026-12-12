import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT_ROOT = path.resolve(process.env.CONTENT_ROOT || path.join(ROOT, '..', 'chinese-language-k12'))
const SOURCE = path.join(CONTENT_ROOT, 'data', 'lexicon.json')
const DATA = path.join(ROOT, 'src', 'data')
const SNAPSHOT = path.join(DATA, 'lexicon-snapshot.json')
const EXPECTED = { idioms: 26359, polyphones: 3401, t2s: 2899 }

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex')
}

// 哈希前按 LF 规范化：内容仓提交侧是 LF，Windows 本地重跑可能留 CRLF，
// 不规范化则快照哈希随机器行尾漂移。
function sha256Text(buffer) {
  return sha256(Buffer.from(buffer.toString('utf8').replace(/\r\n/g, '\n'), 'utf8'))
}

function readSource() {
  if (!fs.existsSync(SOURCE)) throw new Error(`缺少内容仓词库：${SOURCE}；请设置 CONTENT_ROOT`)
  const raw = fs.readFileSync(SOURCE)
  const data = JSON.parse(raw.toString('utf8'))
  for (const [key, count] of Object.entries(EXPECTED)) {
    const actual = Array.isArray(data[key]) ? data[key].length : Object.keys(data[key] || {}).length
    if (actual !== count) throw new Error(`${key} 数量应为 ${count}，实得 ${actual}`)
  }
  if (!Array.isArray(data.idioms) || !data.idioms.every(item => typeof item === 'string' && item.trim())) throw new Error('idioms 格式错误')
  return { data, raw, hash: sha256Text(raw) }
}

function outputs(data) {
  return {
    'idioms.txt': data.idioms.join('\n') + '\n',
    'polyphones.json': JSON.stringify(data.polyphones, null, 2) + '\n',
    't2s.json': JSON.stringify(data.t2s, null, 2) + '\n'
  }
}

export function sync(check = false) {
  const { data, raw, hash } = readSource()
  const files = outputs(data)
  const problems = []
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(DATA, name)
    if (!fs.existsSync(file)) problems.push(`缺少 ${name}`)
    else if (fs.readFileSync(file, 'utf8') !== content) problems.push(`${name} 与内容仓不一致`)
  }
  const snapshot = {
    contentVersion: data.contentVersion,
    sourceSha256: hash,
    counts: data.counts,
    rights: data.rights,
    sources: data.sources
  }
  const snapshotText = JSON.stringify(snapshot, null, 2) + '\n'
  if (!fs.existsSync(SNAPSHOT) || fs.readFileSync(SNAPSHOT, 'utf8') !== snapshotText) problems.push('lexicon-snapshot.json 与内容仓不一致')
  if (check) {
    if (problems.length) throw new Error(problems.join('\n') + '\n运行 npm run sync:lexicon 更新')
    console.log(`[lexicon] 快照一致：${data.counts.idioms} 成语 / ${data.counts.polyphones} 多音字 / ${data.counts.t2s} 繁转简`)
    return snapshot
  }
  fs.mkdirSync(DATA, { recursive: true })
  for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(DATA, name), content, 'utf8')
  fs.writeFileSync(SNAPSHOT, snapshotText, 'utf8')
  console.log(`[lexicon] 已从内容仓同步：${data.counts.idioms} 成语 / ${data.counts.polyphones} 多音字 / ${data.counts.t2s} 繁转简`)
  return snapshot
}

function selftest() {
  const source = { contentVersion: 'test', counts: EXPECTED, rights: { status: 'unverified' }, sources: {}, idioms: ['一丁不识'], polyphones: { 一: 'yi1' }, t2s: { 一: '一' } }
  const files = outputs(source)
  if (files['idioms.txt'] !== '一丁不识\n') throw new Error('成语输出错误')
  if (JSON.parse(files['polyphones.json'])['一'] !== 'yi1') throw new Error('多音字输出错误')
  if (JSON.parse(files['t2s.json'])['一'] !== '一') throw new Error('繁转简输出错误')
  console.log('[lexicon] selftest 通过')
}

const args = process.argv.slice(2)
if (args.includes('--selftest')) selftest()
else sync(args.includes('--check'))
