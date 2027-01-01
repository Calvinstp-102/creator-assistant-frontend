import { bingkai } from '../../global/bingkai'
import { useModulStore } from '../../global/stores/modul'
import App from './app.vue'
import KelolaView from './views/KelolaView.vue'
import KetentuanView from './views/KetentuanView.vue'
import MasukView from './views/MasukView.vue'
import PengaturanView from './views/PengaturanView.vue'
import PersetujuanView from './views/PersetujuanView.vue'
import PrivasiView from './views/PrivasiView.vue'
import UndanganView from './views/UndanganView.vue'

export default bingkai(App, [
  { path: '/pengaturan', component: PengaturanView, meta: { perluMasuk: true } },
  {
    path: '/pengaturan/kelola',
    component: KelolaView,
    meta: { perluMasuk: true },
    // Yang menjaga datanya server (403); di sini hanya supaya halamannya tidak terbuka kosong.
    beforeEnter: () => useModulStore().pengelola || '/pengaturan',
  },
  { path: '/masuk', component: MasukView },
  { path: '/undangan', component: UndanganView },
  { path: '/privasi', component: PrivasiView },
  { path: '/ketentuan', component: KetentuanView },
  { path: '/persetujuan', component: PersetujuanView, meta: { perluMasuk: true } },
  { path: '/akun', redirect: '/pengaturan' },
])
