<script setup lang='ts'>
const props = withDefaults(defineProps<{
  modelValue?: boolean
  direction?: string
  mask?: boolean
}>(), {
  modelValue: false,
  direction: 'bottom',
  mask: true,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const panelRef = ref<HTMLElement>()
let trigger: HTMLElement | null = null

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusables(): HTMLElement[] {
  const panel = panelRef.value
  if (!panel)
    return []
  return [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)]
    .filter(el => el.getClientRects().length > 0 && !el.hasAttribute('inert'))
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault()
    emit('update:modelValue', false)
    return
  }
  if (e.key !== 'Tab')
    return
  const panel = panelRef.value
  // 多个弹层同时在 DOM 里时，只管当前有焦点的那个。
  if (!panel || !panel.contains(document.activeElement))
    return
  const items = focusables()
  const first = items[0]
  const last = items[items.length - 1]
  if (!first || !last) {
    e.preventDefault()
    panel.focus()
  }
  else if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  }
  else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

function cleanup() {
  document.removeEventListener('keydown', onKeydown)
  const el = trigger
  trigger = null
  if (el?.isConnected)
    el.focus()
}

watch(() => props.modelValue, async (open) => {
  if (open) {
    const active = document.activeElement
    trigger = active instanceof HTMLElement && active !== document.body ? active : null
    await nextTick()
    const items = focusables()
    // 先落到第一个按钮；没有按钮时退回第一个可聚焦元素或面板本身。
    ;(items.find(el => el.tagName === 'BUTTON') || items[0] || panelRef.value)?.focus()
    document.addEventListener('keydown', onKeydown)
  }
  else {
    cleanup()
  }
}, { immediate: true })

onBeforeUnmount(cleanup)

const positionClass = computed(() => {
  switch (props.direction) {
    case 'bottom':
      return 'bottom-0 left-0 right-0 border-t'
    case 'top':
      return 'top-0 left-0 right-0 border-b'
    case 'left':
      return 'bottom-0 left-0 top-0 border-r w-max'
    case 'right':
      return 'bottom-0 top-0 right-0 border-l w-max'
    default:
      return ''
  }
})

const containerPositionClass = computed(() => {
  if (props.mask)
    return 'bottom-0 left-0 right-0 top-0'
  switch (props.direction) {
    case 'bottom':
      return 'bottom-0 left-0 right-0'
    case 'top':
      return 'top-0 left-0 right-0'
    case 'left':
      return 'bottom-0 left-0 top-0'
    case 'right':
      return 'bottom-0 top-0 right-0'
    default:
      return ''
  }
})

const transform = computed(() => {
  switch (props.direction) {
    case 'bottom':
      return 'translateY(100%)'
    case 'top':
      return 'translateY(-100%)'
    case 'left':
      return 'translateX(-100%)'
    case 'right':
      return 'translateX(100%)'
    default:
      return ''
  }
})
</script>

<template>
  <div
    fixed z-40
    :class="[containerPositionClass, modelValue ? '' : 'pointer-events-none']"
    :inert="!modelValue"
    :aria-hidden="!modelValue"
  >
    <div
      v-if="mask"
      class="bg-[#241f1a] left-0 right-0 top-0 bottom-0 absolute transition-opacity duration-500 ease-out"
      :class="modelValue ? 'opacity-40' : 'opacity-0'"
      @click="$emit('update:modelValue', false)"
    />
    <!-- scrim 用固定暗色：之前 bg-[var(--ink)] 在暗色主题下是浅色——40% 白雾盖住游戏，
         内容看着「浮」在页面上（实抓）。暗 scrim 亮暗两主题都成立。
         面板 padding-top 让位顶栏：top sheet 从 top-0 铺起，首屏印章曾被 sticky 顶栏拦腰盖住。 -->
    <div
      ref="panelRef"
      class="dc-modal bg-base border-base absolute transition-all duration-200 ease-out max-w-screen max-h-screen overflow-auto scrolls shadow-[var(--shadow)] pt-[var(--dc-nav-h)]"
      :class="[positionClass]"
      :style="modelValue ? {} : { transform }"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
    >
      <slot />
    </div>
  </div>
</template>
