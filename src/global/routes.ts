// Rute tiap modul ditemukan dari foldernya, lalu dijaga: masuk, persetujuan, dan modul yang menyala.
import { createRouter, type RouterHistory, type RouteRecordRaw } from 'vue-router'
import { useAkunStore } from '../modules/akun/stores/akun'
import { menuPertama } from './menu'
import { useModulStore } from './stores/modul'
import StatusView from './views/StatusView.vue'

/** Ekspor bawaan modules/<kode>/routes.ts; kodenya sama dengan kolom kode di tabel modul. */
const PER_MODUL = import.meta.glob<RouteRecordRaw[]>('../modules/*/routes.ts', {
  eager: true,
  import: 'default',
})

const ruteModul = Object.entries(PER_MODUL).flatMap(([berkas, rute]) => {
  const modul = berkas.split('/').at(-2)!
  return rute.map((r): RouteRecordRaw => ({ ...r, meta: { ...r.meta, modul } }))
})

export function buatRouter(history: RouterHistory) {
  const routes: RouteRecordRaw[] = [
    ...ruteModul,
    { path: '/status', component: StatusView },
    { path: '/:sisa(.*)*', redirect: '/', meta: { takAda: true } },
  ]
  const router = createRouter({ history, routes })

  router.beforeEach(async (tujuan) => {
    const modul = useModulStore()
    if (!tujuan.meta.perluMasuk && tujuan.path !== '/masuk') {
      modul.tertahan = ''
      return true
    }

    const akun = useAkunStore()
    const sudah = await akun.pastikan()
    if (!tujuan.meta.perluMasuk) return sudah ? '/' : true
    if (!akun.pengguna) return '/masuk'

    // Sebelum setuju hanya halaman persetujuan (dan halaman publik) yang terbuka.
    if (akun.pengguna.perlu_setuju) return tujuan.path === '/persetujuan' || '/persetujuan'

    const termuat = await modul.pastikan(akun.pengguna.id)
    // Selagi memuat, sesi bisa habis atau versi ketentuan naik.
    if (!akun.pengguna) return '/masuk'
    if (akun.pengguna.perlu_setuju) return '/persetujuan'
    if (tujuan.path === '/persetujuan') return '/'

    // Halaman akun tetap terbuka: keluar dan hapus akun tidak boleh bergantung pada daftar modul.
    if (!termuat && tujuan.meta.modul !== 'akun') {
      modul.tertahan = tujuan.fullPath
      return false
    }
    modul.tertahan = ''
    const pemilik = tujuan.meta.modul
    return pemilik === undefined || modul.nyala(pemilik) ? true : menuPertama(router)
  })

  return router
}
