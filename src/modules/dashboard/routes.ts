import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import HariIniView from './views/HariIniView.vue'

export const ruteDashboard = bingkai(App, [
  { path: '/', component: HariIniView, meta: { perluMasuk: true } },
  { path: '/dashboard', redirect: '/' },
])
