import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import NotifikasiView from './views/NotifikasiView.vue'

export default bingkai(App, [
  { path: '/laporan', redirect: { path: '/kanal', query: { tab: 'laporan' } } },
  { path: '/notifikasi', component: NotifikasiView, meta: { perluMasuk: true } },
])
