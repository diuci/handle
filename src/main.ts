// register vue composition api globally
import { createApp } from 'vue'
import { hydrateData } from './logic/data'

import '@unocss/reset/tailwind.css'
import './styles/main.css'
import '../vendor/diuci-core/styles/chrome.css'
import 'uno.css'
import '../vendor/diuci-core/styles/ui.css'

// 词库从 public/data/ 取回后再挂载应用：词典不再挤进首屏 JS。
hydrateData()
  .catch(err => console.error('[handle] 词库加载失败', err))
  .finally(async () => {
    const { default: App } = await import('./App.vue')
    createApp(App).mount('#app')
  })