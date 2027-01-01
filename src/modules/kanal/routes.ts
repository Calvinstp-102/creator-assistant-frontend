import { modulAktif } from '../../global/app'
import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import KanalView from './views/KanalView.vue'

export default bingkai(App, [
  {
    path: '/kanal',
    component: KanalView,
    meta: { perluMasuk: true },
    // Alamat lama: tab Angka kini halaman sendiri. Selain laporan, semuanya Sambungan,
    // termasuk hasil izin Google (?hasil=) dan tautan email tanpa tab.
    beforeEnter: ({ query }) => {
      if (query.tab === 'angka' && modulAktif('dashboard')) return { path: '/angka', replace: true }
      if (query.tab === 'sambungan' || (query.tab === 'laporan' && modulAktif('laporan')))
        return true
      return { path: '/kanal', query: { ...query, tab: 'sambungan' }, replace: true }
    },
  },
])
