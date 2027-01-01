import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { createWebHistory } from 'vue-router'
import App from './global/app.vue'
import { buatRouter } from './global/routes'
import '@fontsource-variable/anybody/wdth.css'
import '@fontsource-variable/schibsted-grotesk'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/600.css'
import './global/gaya.css'

createApp(App).use(createPinia()).use(buatRouter(createWebHistory())).mount('#app')
