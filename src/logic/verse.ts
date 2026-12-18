/**
 * 五言 / 七言词库与钉死读音。
 *
 * 数据由 tools/build-verse.mjs 从内容仓 diuci/chinese-language-k12 生成：
 *   src/data/verse-pool.json      有序词库（只追加不重排，带 frozen 校验）
 *   src/data/verse-readings.json  每条答案的钉死读音
 *   src/data/verse-fix.json       人工裁决的多音字勘误（构建时合并进上面）
 *
 * 运行时不直接打包 JSON：由 logic/data.ts 启动时取回 public/data/ 下的词库，
 * 再在首次访问时建索引（dataVersion 变化后自动重建）。
 */

import { toSimplified } from '@hankit/tools'
import { dataVersion, runtimeData, type VerseEntry } from './data'
import type { Kind } from './kinds'

export type { VerseEntry }

let indexVersion = -1
let corrected = new Map<string, VerseEntry>()
let index = new Map<string, VerseEntry>()

function ensureVerseIndex() {
  if (indexVersion === dataVersion)
    return
  corrected = new Map<string, VerseEntry>()
  index = new Map<string, VerseEntry>()
  const pool = runtimeData.versePool
  const fixes = runtimeData.verseSourceFixes
  for (const kind of ['wuyan', 'qiyan'] as const) {
    for (const entry of pool[kind] || []) {
      const fix = fixes[entry.word]
      corrected.set(entry.word, fix
        ? {
            ...entry,
            poemId: fix.poemId || entry.poemId,
            source: fix.source || entry.source,
          }
        : entry)
      index.set(entry.word, entry)
    }
  }
  indexVersion = dataVersion
}

export function verseList(kind: Kind): VerseEntry[] {
  ensureVerseIndex()
  if (kind === 'idiom')
    return []
  return (runtimeData.versePool[kind] || []).map(e => corrected.get(e.word) ?? e)
}

/** 这个词组是不是本玩法词库里的句子（繁体输入回退到简体）。 */
export function getVerse(word: string): VerseEntry | undefined {
  ensureVerseIndex()
  const hit = index.get(word)
  if (hit)
    return hit
  return index.get(toSimplified(word))
}

/** 答案的出处，如「唐·王维《使至塞上》」。猜完才给，提前给等于泄题。 */
export function getVerseSource(word: string): string | undefined {
  return getVerse(word)?.source
}

/** 钉死读音；不在词库里就没有钉死读音（返回 undefined，交给词典）。 */
export function getVerseReading(word: string): string | undefined {
  const entry = getVerse(word)
  return entry ? runtimeData.verseReadings[entry.word] : undefined
}