import { modulAktif } from '../../global/app'
import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import KanalView from './views/KanalView.vue'

export const ruteKanal = bingkai(App, [
  {
    path: '/kanal',
    component: KanalView,
    meta: { perluMasuk: true },
    // Tab Angka pindah ke halaman Data. Alamat tanpa tab (tautan email lama) dulu membuka Angka.
    beforeEnter: ({ query }) =>
      modulAktif('dashboard') && !query.hasil && (!query.tab || query.tab === 'angka')
        ? { path: '/', replace: true }
        : true,
  },
])
