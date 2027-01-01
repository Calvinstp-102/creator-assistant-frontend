import { POLA_UUID } from '../../global/api'
import { modulAktif } from '../../global/app'
import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import KalenderView from './views/KalenderView.vue'
import RencanaView from './views/RencanaView.vue'

export const ruteRencana = bingkai(App, [
  { path: '/rencana', component: RencanaView, meta: { perluMasuk: true } },
  {
    path: '/kalender',
    component: KalenderView,
    meta: { perluMasuk: true },
    // Alamat lama ?episode=ID (tautan tersimpan) dialihkan ke halaman episode.
    beforeEnter: (tujuan) => {
      const id = tujuan.query.episode
      return modulAktif('episode') && typeof id === 'string' && POLA_UUID.test(id)
        ? { path: `/episode/${id}`, replace: true }
        : true
    },
  },
])
