import { createRouter, createWebHistory, type RouterHistory, type RouteRecordRaw } from 'vue-router'
import { useAkunStore } from './stores/akun'
import AkunView from './views/AkunView.vue'
import ChatView from './views/ChatView.vue'
import EpisodeView from './views/EpisodeView.vue'
import HariIniView from './views/HariIniView.vue'
import IdeView from './views/IdeView.vue'
import KalenderView from './views/KalenderView.vue'
import KanalView from './views/KanalView.vue'
import LaporanView from './views/LaporanView.vue'
import MasukView from './views/MasukView.vue'
import NotifikasiView from './views/NotifikasiView.vue'
import PengaturanView from './views/PengaturanView.vue'
import RencanaView from './views/RencanaView.vue'
import StatusView from './views/StatusView.vue'
import UndanganView from './views/UndanganView.vue'

const routes: RouteRecordRaw[] = [
  { path: '/', component: HariIniView, meta: { perluMasuk: true } },
  { path: '/dashboard', redirect: '/' },
  { path: '/chat', component: ChatView, meta: { perluMasuk: true } },
  { path: '/ide', component: IdeView, meta: { perluMasuk: true } },
  { path: '/rencana', component: RencanaView, meta: { perluMasuk: true } },
  { path: '/laporan', component: LaporanView, meta: { perluMasuk: true } },
  { path: '/notifikasi', component: NotifikasiView, meta: { perluMasuk: true } },
  {
    path: '/kalender',
    component: KalenderView,
    meta: { perluMasuk: true },
    // Alamat lama ?episode=ID (tautan tersimpan) dialihkan ke halaman episode.
    beforeEnter: (tujuan) => {
      const id = tujuan.query.episode
      return typeof id === 'string' && /^\d+$/.test(id)
        ? { path: `/episode/${id}`, replace: true }
        : true
    },
  },
  { path: '/episode/:id', component: EpisodeView, meta: { perluMasuk: true } },
  { path: '/pengaturan', component: PengaturanView, meta: { perluMasuk: true } },
  { path: '/masuk', component: MasukView },
  { path: '/undangan', component: UndanganView },
  { path: '/status', component: StatusView },
  { path: '/kanal', component: KanalView, meta: { perluMasuk: true } },
  { path: '/akun', component: AkunView, meta: { perluMasuk: true } },
  { path: '/:sisa(.*)*', redirect: '/' },
]

export function buatRouter(history: RouterHistory) {
  const router = createRouter({ history, routes })

  router.beforeEach(async (tujuan) => {
    if (!tujuan.meta.perluMasuk && tujuan.path !== '/masuk') return true

    const sudah = await useAkunStore().pastikan()
    if (tujuan.meta.perluMasuk) return sudah || '/masuk'
    return sudah ? '/' : true
  })

  return router
}

export const router = buatRouter(createWebHistory())
