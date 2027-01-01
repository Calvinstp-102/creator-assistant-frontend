import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import KanalView from './views/KanalView.vue'

export const ruteKanal = bingkai(App, [
  { path: '/kanal', component: KanalView, meta: { perluMasuk: true } },
])
