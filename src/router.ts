import { createRouter, createWebHistory, type RouterHistory, type RouteRecordRaw } from 'vue-router'
import { useAkunStore } from './stores/akun'
import AkunView from './views/AkunView.vue'
import DashboardView from './views/DashboardView.vue'
import KanalView from './views/KanalView.vue'
import MasukView from './views/MasukView.vue'
import StatusView from './views/StatusView.vue'
import UndanganView from './views/UndanganView.vue'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/dashboard' },
  { path: '/dashboard', component: DashboardView, meta: { perluMasuk: true } },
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
    return sudah ? '/dashboard' : true
  })

  return router
}

export const router = buatRouter(createWebHistory())
