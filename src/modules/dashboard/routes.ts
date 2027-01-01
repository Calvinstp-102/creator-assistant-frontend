import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import DataView from './views/DataView.vue'

export const ruteDashboard = bingkai(App, [
  { path: '/', component: DataView, meta: { perluMasuk: true } },
  { path: '/dashboard', redirect: '/' },
])
