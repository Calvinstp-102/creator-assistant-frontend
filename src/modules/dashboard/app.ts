import type { ModulApp } from '../../global/app'
import { useDashboardStore } from './stores/dashboard'

export const modulDashboard: ModulApp = {
  nama: 'dashboard',
  // Laporan mingguan dan Sambungan dibuka dari tab halaman Data.
  menu: [{ ke: '/', nama: 'Data', ikon: 'kanal', urut: 1, juga: ['/kanal'] }],
  pasang: () => ({ kosongkan: useDashboardStore().kosongkan }),
}
