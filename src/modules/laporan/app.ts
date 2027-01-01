import type { ModulApp } from '../../global/app'
import { useLaporanStore } from './stores/laporan'
import { useNotifikasiStore } from './stores/notifikasi'

export default {
  pasang: () => {
    const laporan = useLaporanStore()
    const notifikasi = useNotifikasiStore()
    return {
      kosongkan: () => {
        laporan.kosongkan()
        notifikasi.kosongkan()
      },
      // Jumlah belum dibaca di lonceng.
      sesudahMasuk: () => void notifikasi.muat(),
    }
  },
} satisfies ModulApp
