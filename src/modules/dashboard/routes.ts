import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import AngkaView from './views/AngkaView.vue'
import BerandaView from './views/BerandaView.vue'

export default bingkai(App, [
  { path: '/', component: BerandaView, meta: { perluMasuk: true } },
  { path: '/angka', component: AngkaView, meta: { perluMasuk: true } },
  { path: '/dashboard', redirect: '/' },
])
