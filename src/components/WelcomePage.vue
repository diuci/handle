<script setup lang="ts">
import { kind, showHelp, useMask } from '~/state'
import { initialized, inputMode } from '~/storage'
import { t } from '~/i18n'
import KindSwitch from './KindSwitch.vue'

function start() {
  showHelp.value = false
  useMask.value = false
  initialized.value = true
}

const final = computed(() => ({ py: 'uo', zy: 'ㄨㄛ', sp: 'o' }[inputMode.value]))
// 成语玩法沿用上游的文案与例子；五言 / 七言换一套说法和例子。
const isIdiom = computed(() => kind.value === 'idiom')

/**
 * 规则页的例子必须和当前玩法同字数，否则七言玩法下面摆一行五言，
 * 后面两个空格子看起来像坏了。两句都取自诗句词库，不是编的。
 */
const verseDemo = computed(() => kind.value === 'qiyan'
  ? { guess: '病树前头万木春', answer: '千树万树梨花开' }
  : { guess: '千山鸟飞绝', answer: '众鸟高飞尽' })
</script>

<template>
  <div id="welcome-kind-panel" p="x5 y6" flex="~ col gap-2 y-center" relative>
    <div v-if="initialized" absolute top-4 right-4 flex="~ gap-3">
      <button icon-btn aria-label="关闭" @click="start()">
        <div i-carbon-close />
      </button>
    </div>

    <!-- 品牌与主题按钮只在统一顶栏出现一次；这里只做内容页的标题块（胶囊眉题 + 标题 + 一句说明） -->
    <div class="welcome-head">
      <span class="dc-kicker">汉字 · 每天猜一个成语</span>
      <div class="welcome-name">汉兜</div>
      <div class="welcome-sub">
        {{ t('description') }}
      </div>
    </div>

    <div h-1px w-10 border="b base" m4 />

    <KindSwitch class="mb2" controls="welcome-kind-panel" />

    <p text-xl font-serif mb4>
      <b>{{ t('rule') }}</b>
    </p>

    <template v-if="!isIdiom">
      <p>{{ t('intro-verse-1') }}</p>
      <p>{{ t('intro-verse-2') }}</p>
    </template>

    <p>{{ t('intro-1') }} <b text-ok>{{ t('target-' + kind) }}</b>。</p>
    <p>{{ t('intro-3') }}</p>
    <div h-1px w-10 border="b base" m4 />

    <template v-if="isIdiom">
      <WordBlocks my2 :word="t('example-1')" :revealed="true" answer=" 门  " />
      <p>{{ t('intro-4') }} <b text-ok>{{ t('intro-5') }}</b> {{ t('intro-6') }}</p>

      <WordBlocks my2 :word="t('example-2')" :revealed="true" answer="一一一水" />
      <p>{{ t('intro-7') }} <b text-mis>{{ t('intro-8') }}</b> {{ t('intro-9') }}</p>

      <WordBlocks my2 :word="t('example-3')" :revealed="true" answer="桥它拖 " />
      <p max-w-130>
        {{ t('intro-10') }} <b>{{ t('intro-11') }}</b> {{ t('intro-12') }}
        {{ t('intro-13') }} <b>{{ t('intro-14') }}</b> {{ t('intro-15') }} <b op80>{{ t('intro-14') }}</b> {{ t('intro-16') }}
        {{ t('intro-17') }} <b text-mis>{{ final }}</b> {{ t('intro-19') }}
      </p>

      <WordBlocks my2 :word="t('example-4')" :revealed="true" answer="武运昌隆" />
      <p>{{ t('intro-20') }}</p>
    </template>

    <template v-else>
      <WordBlocks my2 :word="verseDemo.guess" :revealed="true" :answer="verseDemo.answer" />
      <p max-w-130>
        {{ t('verse-rule-1') }}
        {{ t('intro-10') }} <b>{{ t('intro-11') }}</b> {{ t('intro-12') }}{{ t('verse-rule-2') }}
      </p>

      <WordBlocks my2 :word="verseDemo.answer" :revealed="true" :answer="verseDemo.answer" />
      <p>{{ t('intro-20-verse') }}</p>
      <p op60>{{ t('intro-verse-3') }}</p>
    </template>

    <div h-1px w-10 border="b base" m4 />

    <button btn p="x4 y2" @click="start()">
      <span tracking-1 pl1>{{ t('start') }}</span>
    </button>
    <!-- 辅助说明只有一档字号：这句与上面那句副标题同为 op80 text-sm（规范 §5） -->
    <div op80 text-sm>
      {{ t('update-tip') }}
    </div>

    <div h-1px w-10 border="b base" m4 />

    <Settings :lite="true" />

    <div h-1px w-10 border="b base" m4 />

    <div op40 text-sm text-center max-w-130 leading-6>
      玩法与词库来自 <a op70 hover:op100 href="https://github.com/antfu/handle" target="_blank" rel="noopener">汉兜 Handle</a>（Anthony Fu &amp; Inès，MIT）；<br>
      古诗文原文按公有领域使用，选目与注音来自 <a op70 hover:op100 href="https://github.com/diuci/chinese-language-k12" target="_blank" rel="noopener">chinese-language-k12</a>（CC BY 4.0）<br>
      猜完字，去 <a op70 hover:op100 href="https://jiagu.diuci.com/stories/">画甲骨读字源故事</a> · <a op70 hover:op100 href="https://k12.diuci.com/zibian/">学语文字词辨析</a> · <a op70 hover:op100 href="https://zimi.diuci.com/book/lamp/">猜灯谜</a>
    </div>
  </div>
</template>

<style scoped>
.welcome-head { display: grid; gap: 8px; justify-items: center; }
.welcome-name { font-family: var(--round); font-size: 2.4rem; line-height: 1.15; letter-spacing: .14em; color: var(--ink); }
.welcome-sub { font-size: 15px; line-height: 1.7; color: var(--ink-soft); }
</style>
