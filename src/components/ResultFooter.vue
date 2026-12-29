<script setup lang="ts">
import { formatDuration, meta } from '~/storage'
import { t } from '~/i18n'
import { answer, dayNoHanzi, kind } from '~/state'
import relatedJson from '~/data/related.json'

type HandleRelated = {
  glyphs: Record<string, string>
  verses: Record<string, { poemId: string; title: string; url: string }>
  idioms: Record<string, { id: string; url: string; story?: { slug: string; title: string } }>
}
const rel = relatedJson as unknown as HandleRelated

defineProps<{
  day?: boolean
}>()

const hintText = computed(() => {
  if (!meta.value.hintLevel)
    return t('hint-level-none')
  else if (meta.value.hintLevel === 1)
    return t('hint-level-1')
  else
    return t('hint-level-2')
})

// 出处只在猜完之后再出现：提前给等于泄题。
const source = computed(() => {
  if (kind.value === 'idiom')
    return undefined
  return answer.value.source
})

// 猜完后的延伸入口：汉兜字卡 / 诗句 → 画甲骨、学语文原篇、故事馆故事、字词辨析。
const relatedLinks = computed(() => {
  const w = answer.value.word || ''
  const out: { label: string; href: string }[] = []
  const seen = new Set<string>()
  const add = (label: string, href: string) => {
    if (!href || seen.has(href) || out.length >= 5) return
    seen.add(href)
    out.push({ label, href })
  }
  if (kind.value === 'idiom') {
    const info = rel.idioms[w]
    if (info?.story) add(`读故事《${info.story.title}》`, `https://ciju.diuci.com/gushi/${info.story.slug}/`)
    else if (info) add(`成语「${w}」释义与用法`, info.url)
    for (const ch of Array.from(w)) {
      const gid = rel.glyphs[ch]
      if (gid) add(`看「${ch}」的甲骨字源`, `https://jiagu.diuci.com/stories/${gid}/`)
    }
    add('学语文 · 字词辨析', 'https://k12.diuci.com/zibian/')
  } else {
    const verse = rel.verses[w]
    if (verse) add(`回学语文读《${verse.title}》`, verse.url)
    let glyphCount = 0
    for (const ch of Array.from(w)) {
      const gid = rel.glyphs[ch]
      if (gid && glyphCount < 2) { add(`看「${ch}」的甲骨字源`, `https://jiagu.diuci.com/stories/${gid}/`); glyphCount++ }
    }
    add('学语文 · 字词辨析', 'https://k12.diuci.com/zibian/')
  }
  return out
})
</script>

<template>
  <div op80 my1 text-sm ws-nowrap text-center>
    <template v-if="day">
      {{ dayNoHanzi }} ·
    </template>
    {{ hintText }} ·
    <template v-if="meta.strict">
      {{ t('strict-mode') }} ·
    </template>
    {{ formatDuration(meta.duration || 0) }}
  </div>
  <div v-if="source" op60 my1 text-sm font-serif text-center>
    {{ t('verse-source') }}：{{ source }}
  </div>
  <div v-if="!day && relatedLinks.length" flex="~ wrap" gap="x3 y1" justify-center my1 px2 text-[13px] text-center>
    <a
      v-for="l in relatedLinks" :key="l.href"
      :href="l.href" target="_blank" rel="noopener"
      op70 hover:op100 underline underline-offset-2 decoration-dotted
    >{{ l.label }}</a>
  </div>
</template>
