// Isi kerangka yang sama di semua desain: menu, penanda halaman kini, dan lonceng.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useNotifikasiStore } from '../../modules/laporan/stores/notifikasi'
import { modulAktif } from '../app'
import { menuAktif } from '../menu'

export function useMenu() {
  const notifikasi = useNotifikasiStore()
  const rute = useRoute()
  const adaNotifikasi = modulAktif('laporan')
  const MENU = menuAktif()

  const menu = computed(() =>
    MENU.map((m) => ({
      ...m,
      kini:
        rute.path === m.ke ||
        !!m.juga?.includes(rute.path) ||
        (!!m.awalan && rute.path.startsWith(m.awalan)),
    })),
  )
  const labelLonceng = computed(() =>
    notifikasi.belumDibaca ? `Notifikasi, ${notifikasi.belumDibaca} belum dibaca` : 'Notifikasi',
  )

  return { rute, menu, notifikasi, adaNotifikasi, labelLonceng }
}
