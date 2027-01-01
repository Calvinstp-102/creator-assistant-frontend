// Menggabungkan rute modul aktif dengan penjaga masuk dan persetujuan.
import { createRouter, type RouterHistory, type RouteRecordRaw } from 'vue-router'
import { ruteAkun } from '../modules/akun/routes'
import { useAkunStore } from '../modules/akun/stores/akun'
import { ruteDashboard } from '../modules/dashboard/routes'
import { ruteEpisode } from '../modules/episode/routes'
import { ruteKanal } from '../modules/kanal/routes'
import { ruteLaporan } from '../modules/laporan/routes'
import { ruteRencana } from '../modules/rencana/routes'
import { ruteTanya } from '../modules/tanya/routes'
import { modulAktif, type NamaModul } from './app'
import { menuAktif } from './menu'
import StatusView from './views/StatusView.vue'

const PER_MODUL: [NamaModul, RouteRecordRaw[]][] = [
  ['akun', ruteAkun],
  ['kanal', ruteKanal],
  ['dashboard', ruteDashboard],
  ['laporan', ruteLaporan],
  ['tanya', ruteTanya],
  ['rencana', ruteRencana],
  ['episode', ruteEpisode],
]

export function buatRouter(history: RouterHistory) {
  const routes: RouteRecordRaw[] = [
    ...PER_MODUL.filter(([nama]) => modulAktif(nama)).flatMap(([, rute]) => rute),
    // Tanpa Dashboard, "/" membuka halaman menu aktif pertama.
    ...(modulAktif('dashboard') ? [] : [{ path: '/', redirect: menuAktif()[0]!.ke }]),
    { path: '/status', component: StatusView },
    { path: '/:sisa(.*)*', redirect: '/' },
  ]
  const router = createRouter({ history, routes })

  router.beforeEach(async (tujuan) => {
    if (!tujuan.meta.perluMasuk && tujuan.path !== '/masuk') return true

    const akun = useAkunStore()
    const sudah = await akun.pastikan()
    if (!tujuan.meta.perluMasuk) return sudah ? '/' : true
    if (!sudah) return '/masuk'

    // Sebelum setuju hanya halaman persetujuan (dan halaman publik) yang terbuka.
    if (akun.pengguna?.perlu_setuju) return tujuan.path === '/persetujuan' || '/persetujuan'
    return tujuan.path === '/persetujuan' ? '/' : true
  })

  return router
}
