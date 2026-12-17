import { getPinyinRaw, toSimplified } from '@hankit/tools'
import { hasIdiom, runtimeData } from './data'
import { getVerseReading } from './verse'

export function getIdiom(word: string): [string, string | undefined] | undefined {
  const simplified = toSimplified(word)
  const polyphones = runtimeData.polyphones
  if (polyphones[word])
    return [word, polyphones[word]]
  if (polyphones[simplified])
    return [word, polyphones[simplified]]
  if (hasIdiom(word))
    return [word, undefined]
  if (hasIdiom(simplified))
    return [simplified, undefined]
  return undefined
}

export function getPinyin(word: string) {
  // 五言 / 七言的答案有钉死读音，优先用它：多音字在这里是人工裁决过的。
  const verse = getVerseReading(word)
  const parts = verse
    ? verse.split(/\s+/g)
    : (() => {
        const data = getIdiom(word)
        return data?.[1]
          ? data[1].split(/\s+/g)
          : getPinyinRaw(data?.[0] || toSimplified(word), { style: getPinyinRaw.STYLE_TONE2 }).map(i => i[0])
      })()
  // https://baike.baidu.com/item/%E6%B1%89%E8%AF%AD%E6%8B%BC%E9%9F%B3%E6%96%B9%E6%A1%88/1884432
  return parts.map(i => i
    .replace(/^(y|j|q|x)u([a-z]*[0-9]?)$/g, '$1v$2'),
  )
}