<script setup lang="ts">
import { answer, dayNo, isDev, isFailed, isFinished, kind, showCheatSheet, showFailed, showHelp, showHint, triesLimit, wordLength } from '~/state'
import { markStart, meta, tries, useNoHint, useStrictMode } from '~/storage'
import { t } from '~/i18n'
import { checkValidIdiom, checkValidVerse, filterNonChineseChars } from '~/logic'

const el = ref<HTMLInputElement>()
const input = ref('')
const inputValue = ref('')
const showToast = autoResetRef(false, 1000)
const shake = autoResetRef(false, 500)

const isFinishedDelay = debouncedRef(isFinished, 800)

/**
 * 答案那一行显示的字形：v4 起全站仅简体，一律简体。
 * 猜的匹配、拼音、词库校验都走简体归一化，繁体输入照样对得上（t2s 归一化保留）。
 */
const answerShown = computed(() => answer.value.word)

/** 校验按玩法分：成语查成语库，诗句查诗句库，宽松模式下都只查字数。 */
function valid(word: string) {
  return kind.value === 'idiom'
    ? checkValidIdiom(word, useStrictMode.value)
    : checkValidVerse(word, kind.value, useStrictMode.value)
}

function enter() {
  if (input.value.length !== wordLength.value)
    return
  if (!valid(input.value)) {
    showToast.value = true
    shake.value = true
    return false
  }
  if (meta.value.strict == null)
    meta.value.strict = useStrictMode.value
  tries.value.push(input.value)
  input.value = ''
  inputValue.value = ''
}
function reset() {
  tries.value = []
  meta.value = {}
  input.value = ''
  inputValue.value = ''
}
function handleInput(e: Event) {
  const el = (e.target! as HTMLInputElement)
  input.value = filterNonChineseChars(el.value, wordLength.value)
  markStart()
}
function focus() {
  el.value?.focus()
}
function hint() {
  meta.value.hint = true
  if (!meta.value.hintLevel)
    meta.value.hintLevel = 1
  showHint.value = true
}
function sheet() {
  showCheatSheet.value = !showCheatSheet.value
}
function onKindChange() {
  input.value = ''
  inputValue.value = ''
  showFailed.value = false
  showHint.value = false
  showCheatSheet.value = false
  focus()
}

watchEffect(() => {
  if (!showHelp.value)
    focus()
})

watchEffect(() => {
  if (isFailed.value && !meta.value.failed) {
    meta.value.failed = true
    setTimeout(() => {
      showFailed.value = true
    }, 1200)
  }
})
</script>

<template>
  <div>
    <div id="play-kind-panel" flex="~ col" pt4 items-center>
      <KindSwitch controls="play-kind-panel" @change="onKindChange()" />

      <WordBlocks v-for="w, i of tries" :key="i" :word="w" :revealed="true" @click="focus()" />

      <template v-if="meta.answer">
        <div my4>
          <div font-serif p2>
            {{ t('correct-answer') }}
          </div>
          <WordBlocks :word="answerShown" />
        </div>
      </template>

      <WordBlocks
        v-if="!isFinished"
        :class="{ shake }"
        :word="input"
        :active="true"
        @click="focus()"
      />

      <div mt-1 />

      <Transition name="fade-out">
        <div v-if="!isFinished" flex="~ col gap-2" items-center>
          <div relative border="2 base rounded-[var(--radius)]">
            <input
              ref="el"
              v-model="inputValue"
              bg-transparent w-full max-w-86 p3 outline-none text-center
              type="text"
              autocomplete="false"
              :placeholder="t('input-placeholder-' + kind)"
              :aria-label="t('input-placeholder-' + kind)"
              :disabled="isFinished"
              :class="{ shake }"
              @input="handleInput"
              @keydown.enter="enter"
            >
            <div
              absolute top-0 left-0 right-0 bottom-0
              flex="~ center" bg-base
              transition-all duration-300 text-mis
              pointer-events-none
              :class="showToast ? '' : 'op0 translate-y--1'"
            >
              <span tracking-1 pl1>
                {{ kind === 'idiom' ? t('invalid-idiom') : t('invalid-verse') }}
              </span>
            </div>
          </div>
          <button
            mt3
            btn p="x6 y2"
            :disabled="input.length !== wordLength"
            @click="enter"
          >
            {{ t('ok-spaced') }}
          </button>
          <div v-if="tries.length > 4 && !isFailed" op80>
            {{ t('tries-rest', triesLimit - tries.length) }}
          </div>
          <button v-if="isFailed" square-btn @click="showFailed = true">
            <div i-mdi-emoticon-devil-outline /> {{ t('view-answer') }}
          </button>

          <div flex="~ center" mt4 :class="isFinished ? 'op0! pointer-events-none' : ''">
            <button v-if="!useNoHint" mx2 icon-btn text-base pb2 gap-1 flex="~ center" @click="hint()">
              <div i-carbon-idea /> {{ t('hint') }}
            </button>
            <button mx2 icon-btn text-base pb2 gap-1 flex="~ center" @click="sheet()">
              <div i-carbon-grid /> {{ t('cheatsheet') }}
            </button>
          </div>
        </div>
      </Transition>
      <Transition name="fade-in">
        <div v-if="isFinishedDelay && isFinished">
          <ResultFooter />
          <Countdown />
        </div>
      </Transition>

      <template v-if="isDev">
        <div h-200 />
        <div op80 mb-2>
          测试用
        </div>
        <div flex gap2>
          <a
            class="btn"
            :href="`/?dev=hey&mode=` + kind + `&d=` + (dayNo - 1)"
          >
            上一天
          </a>
          <button
            class="btn"
            @click="reset"
          >
            重置
          </button>
          <a
            class="btn"
            :href="`/?dev=hey&mode=` + kind + `&d=` + (dayNo + 1)"
          >
            下一天
          </a>
        </div>
      </template>
    </div>
  </div>
</template>
