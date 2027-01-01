import type { ModulApp } from '../../global/app'
import { useDashboardStore } from './stores/dashboard'
import { useSusunanStore } from './stores/susunan'

export const modulDashboard: ModulApp = {
  nama: 'dashboard',
  // Laporan mingguan dan Sambungan dibuka dari tab halaman Data.
  menu: [{ ke: '/', nama: 'Data', ikon: 'kanal', urut: 1, juga: ['/kanal'] }],
  pasang: () => {
    const angka = useDashboardStore()
    const susunan = useSusunanStore()
    return {
      kosongkan: () => {
        angka.kosongkan()
        susunan.kosongkan()
      },
      belumDisimpan: () => susunan.berubah,
    }
  },
}
