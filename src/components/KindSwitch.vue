<script setup lang="ts">
import { KINDS, KIND_LABEL_KEY, type Kind } from '~/logic'
import { kind } from '~/state'
import { t } from '~/i18n'

// 换玩法要先把上一局的弹层收起来，否则切到五言还挂着成语的失败弹窗。
const emit = defineEmits<{
  (e: 'change'): void
}>()
const props = defineProps<{
  // 对应的 tabpanel id；两处用法（游戏区 / 规则页）各有各的面板。
  controls?: string
}>()

const btnEls = ref<HTMLButtonElement[]>([])
function setBtn(el: unknown, i: number) {
  if (el instanceof HTMLElement)
    btnEls.value[i] = el as HTMLButtonElement
}

function pick(k: Kind) {
  if (kind.value === k)
    return
  kind.value = k
  // URL 与本地记忆一起走，刷新或分享链接都不会退回旧玩法。
  const url = new URL(window.location.href)
  url.searchParams.set('mode', k)
  history.replaceState(history.state, '', url.pathname + url.search + url.hash)
  emit('change')
}

/** 原生 tablist：左右方向键切换并移动焦点，Tab 只进出整个组。 */
function move(delta: number) {
  const next = KINDS[(KINDS.indexOf(kind.value) + delta + KINDS.length) % KINDS.length]
  pick(next)
  nextTick(() => btnEls.value[KINDS.indexOf(next)]?.focus())
}
</script>

<template>
  <div
    class="kind-switch"
    role="tablist"
    :aria-label="t('kind-switch')"
    @keydown.left.prevent="move(-1)"
    @keydown.right.prevent="move(1)"
  >
    <button
      v-for="(k, i) of KINDS" :key="k"
      :ref="(el) => setBtn(el, i)"
      class="kind-btn"
      :class="{ on: kind === k }"
      role="tab"
      :aria-selected="kind === k"
      :aria-controls="props.controls"
      :tabindex="kind === k ? 0 : -1"
      @click="pick(k)"
    >
      {{ t(KIND_LABEL_KEY[k]) }}
    </button>
  </div>
</template>

<style scoped>
/* v2.2（第三轮 UI 归一）：换成全站统一的 46px 胶囊，朱砂实底表示当前玩法（与猜字谜/画甲骨的页签同款）。 */
.kind-switch {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
.kind-btn {
  appearance: none;
  border: 1px solid var(--line);
  background: var(--surface-hi);
  color: var(--ink-soft);
  font-family: var(--round);
  font-size: 15px;
  letter-spacing: 0.02em;
  min-height: 46px;
  padding: 0 22px;
  border-radius: 999px;
  cursor: pointer;
  transition: background-color .2s ease, color .2s ease, border-color .2s ease;
}
.kind-btn:hover {
  color: var(--cinnabar);
  border-color: var(--cinnabar);
}
.kind-btn.on {
  background: var(--cinnabar);
  border-color: var(--cinnabar);
  color: var(--on-accent);
}
</style>
