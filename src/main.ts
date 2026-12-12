// register vue composition api globally
import { createApp } from 'vue'
import App from './App.vue'

import '@unocss/reset/tailwind.css'
import './styles/main.css'
import '../vendor/diuci-core/styles/chrome.css'
import 'uno.css'
import '../vendor/diuci-core/styles/ui.css'

const app = createApp(App)
app.mount('#app')
