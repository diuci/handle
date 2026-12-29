<script setup lang="ts">
import '~/init'
import { answer, dayNo, dayNoHanzi, daySince, isDev, showDashboard, showHelp, showSettings, useMask, wordLength } from '~/state'
import { colorblind, gamesCount } from '~/storage'
import { DAYS_PLAY_BACK } from '~/logic/constants'
import SiteHeader from '../vendor/diuci-core/components/SiteHeader.vue'
import SiteFooter from '../vendor/diuci-core/components/SiteFooter.vue'
import MobileTabBar from '../vendor/diuci-core/components/MobileTabBar.vue'

const { height, width } = useWindowSize()
const toggleSettings = useToggle(showSettings)
const toggleDashboard = useToggle(showDashboard)
function openHelp() {
  showHelp.value = true
  useMask.value = false
}

watchEffect(() => {
  document.documentElement.style.setProperty('--vh', `` + (height.value / 100) + `px`)
})

/**
 * 格子尺寸。上游写死 5rem（80px）+ 每格 0.25rem 外边距，
 * 七言 7 格就是 7 × 88 = 616px，414px 的手机直接溢出。
 * 这里按「视口宽度 ÷ 格数」现算，上限仍是 80px，所以成语玩法看起来没变。
 */
watchEffect(() => {
  const n = wordLength.value
  // 七言格子密，间距收一半，不然 7 格在手机上更挤
  const gap = n >= 7 ? 2 : 4
  // 40px 是留给最挤的那个容器：规则页弹层自己还有 x5（20px × 2）的内边距，
  // 看板只有 p4（16px × 2）。按最挤的算，两边都不会被挤扁。
  const available = Math.min(width.value, 640) - 40
  const tile = Math.max(34, Math.min(80, Math.floor((available - n * gap * 2) / n)))
  const root = document.documentElement.style
  root.setProperty('--tile', `` + tile + `px`)
  root.setProperty('--tile-gap', `` + gap + `px`)
})
</script>

<template>
  <main class="dc-main" id="main-content" tabindex="-1" text="center" select-none :class="{ colorblind }">
    <h1 class="sr-only">汉兜 · 每天猜一个成语</h1>
    <NotTodayBanner v-if="dayNo < daySince" />
    <SiteHeader current-site="handle" />
    <div class="handle-toolbar">
      <div class="handle-tools" aria-label="游戏工具">
        <button type="button" @click="openHelp()">玩法说明</button>
        <button v-if="gamesCount" type="button" @click="toggleDashboard()">战绩</button>
        <button type="button" @click="toggleSettings()">设置</button>
      </div>
      <span class="handle-day">{{ dayNoHanzi }}</span>
    </div>
    <div p="3">
      <NoQuizToday v-if="!answer.word" />
      <NoFuturePlay v-else-if="dayNo > daySince && !isDev" />
      <NoPastPlay v-else-if="daySince - dayNo > DAYS_PLAY_BACK && !isDev" />
      <Play v-else />
    </div>
    <ModalsLayer />
    <Confetti />
    <MobileTabBar current-site="handle" />
  </main>
  <!-- 页脚在 .dc-main 之外：main 是 100% 高的应用外壳，
       棋盘那几个 absolute 层铺满整屏，页脚放在里面会被棋盘盖住。 -->
  <SiteFooter />
</template>

<style scoped>
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.handle-toolbar{
  max-width:760px;margin:12px auto 0;padding:0 16px;
  display:flex;align-items:center;justify-content:space-between;gap:12px
}
.handle-tools{display:flex;flex-wrap:wrap;gap:8px}
.handle-tools button{
  display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:999px;
  background:var(--surface-hi);color:var(--ink-soft);font-family:var(--round);font-size:15px;cursor:pointer
}
.handle-tools button:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.handle-day{color:var(--ink-faint);font-size:13px;white-space:nowrap}
@media(max-width:480px){
  .handle-toolbar{align-items:flex-start;flex-direction:column;gap:6px}
  .handle-day{padding-left:2px}
}
</style>
