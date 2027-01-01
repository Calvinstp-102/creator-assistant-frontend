import { createRouter, createWebHistory, type RouterHistory, type RouteRecordRaw } from 'vue-router'
import { POLA_UUID } from './api/klien'
import { useAkunStore } from './stores/akun'
import ChatView from './views/ChatView.vue'
import EpisodeView from './views/EpisodeView.vue'
import HariIniView from './views/HariIniView.vue'
import IdeView from './views/IdeView.vue'
import KalenderView from './views/KalenderView.vue'
import KanalView from './views/KanalView.vue'
import KetentuanView from './views/KetentuanView.vue'
import MasukView from './views/MasukView.vue'
import NotifikasiView from './views/NotifikasiView.vue'
import PengaturanView from './views/PengaturanView.vue'
import PersetujuanView from './views/PersetujuanView.vue'
import PrivasiView from './views/PrivasiView.vue'
import RencanaView from './views/RencanaView.vue'
import StatusView from './views/StatusView.vue'
import UndanganView from './views/UndanganView.vue'

const routes: RouteRecordRaw[] = [
  { path: '/', component: HariIniView, meta: { perluMasuk: true } },
  { path: '/dashboard', redirect: '/' },
  { path: '/chat', component: ChatView, meta: { perluMasuk: true } },
  { path: '/ide', component: IdeView, meta: { perluMasuk: true } },
  { path: '/rencana', component: RencanaView, meta: { perluMasuk: true } },
  { path: '/laporan', redirect: { path: '/kanal', query: { tab: 'laporan' } } },
  { path: '/notifikasi', component: NotifikasiView, meta: { perluMasuk: true } },
  {
    path: '/kalender',
    component: KalenderView,
    meta: { perluMasuk: true },
    // Alamat lama ?episode=ID (tautan tersimpan) dialihkan ke halaman episode.
    beforeEnter: (tujuan) => {
      const id = tujuan.query.episode
      return typeof id === 'string' && POLA_UUID.test(id)
        ? { path: `/episode/${id}`, replace: true }
        : true
    },
  },
  { path: '/episode/:id', component: EpisodeView, meta: { perluMasuk: true } },
  { path: '/pengaturan', component: PengaturanView, meta: { perluMasuk: true } },
  { path: '/masuk', component: MasukView },
  { path: '/undangan', component: UndanganView },
  { path: '/privasi', component: PrivasiView },
  { path: '/ketentuan', component: KetentuanView },
  { path: '/persetujuan', component: PersetujuanView, meta: { perluMasuk: true } },
  { path: '/status', component: StatusView },
  { path: '/kanal', component: KanalView, meta: { perluMasuk: true } },
  { path: '/akun', redirect: '/pengaturan' },
  { path: '/:sisa(.*)*', redirect: '/' },
]

export function buatRouter(history: RouterHistory) {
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

export const router = buatRouter(createWebHistory())
