import type { ModulApp } from '../../global/app'
import { useDashboardStore } from './stores/dashboard'

export const modulDashboard: ModulApp = {
  nama: 'dashboard',
  menu: [{ ke: '/', nama: 'Hari ini', ikon: 'hari', urut: 1 }],
  pasang: () => ({ kosongkan: useDashboardStore().kosongkan }),
}
