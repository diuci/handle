/**
 * 汉兜运行时词库。
 *
 * 词典（两万六千条成语 + 多音字表 + 五/七言诗库）不再打进首屏 JS：
 * 构建前由 tools/sync-data-public.mjs 复制到 public/data/，启动时并行取回归档，
 * 再挂载 Vue。好处是首屏 JS 从 876 KB 降到预算内，词库仍可被浏览器缓存。
 */

export interface VerseEntry {
  word: string
  source: string
  poemId: string
}

export interface VersePoolFile {
  contentVersion: string
  frozen: Record<string, { count: number, sha256: string }>
  wuyan: VerseEntry[]
  qiyan: VerseEntry[]
}

export interface RuntimeWordData {
  idioms: string[]
  polyphones: Record<string, string>
  versePool: VersePoolFile
  verseReadings: Record<string, string>
  verseSourceFixes: Record<string, { source?: string, poemId?: string, derive?: string, why: string }>
}

export const runtimeData: RuntimeWordData = {
  idioms: [],
  polyphones: {},
  versePool: { contentVersion: '', frozen: {}, wuyan: [], qiyan: [] },
  verseReadings: {},
  verseSourceFixes: {},
}

let idiomSet = new Set<string>()
let loaded = false
export let dataVersion = 0

export function hasIdiom(word: string): boolean {
  return idiomSet.has(word)
}

export function applyWordData(input: RuntimeWordData): void {
  runtimeData.idioms = input.idioms || []
  runtimeData.polyphones = input.polyphones || {}
  runtimeData.versePool = input.versePool || { contentVersion: '', frozen: {}, wuyan: [], qiyan: [] }
  runtimeData.verseReadings = input.verseReadings || {}
  runtimeData.verseSourceFixes = input.verseSourceFixes || {}
  idiomSet = new Set(runtimeData.idioms)
  loaded = true
  dataVersion += 1
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { cache: 'force-cache' })
  if (!res.ok) throw new Error(`词库加载失败：${url} (${res.status})`)
  return res.text()
}

export async function hydrateData(): Promise<void> {
  if (loaded) return
  const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')
  const [idiomsText, polyphones, versePool, verseReadings, verseSourceFixes] = await Promise.all([
    fetchText(`${base}data/idioms.txt`),
    fetchText(`${base}data/polyphones.json`).then(t => JSON.parse(t) as Record<string, string>),
    fetchText(`${base}data/verse-pool.json`).then(t => JSON.parse(t) as VersePoolFile),
    fetchText(`${base}data/verse-readings.json`).then(t => JSON.parse(t) as Record<string, string>),
    fetchText(`${base}data/verse-source-fixes.json`).then(t => JSON.parse(t) as RuntimeWordData['verseSourceFixes']),
  ])
  applyWordData({
    idioms: idiomsText.split('\n').map(i => i.trim()).filter(Boolean),
    polyphones,
    versePool,
    verseReadings,
    verseSourceFixes,
  })
}