// Isi kerangka yang sama di semua desain: menu, penanda halaman kini, dan lonceng.
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useNotifikasiStore } from '../../modules/laporan/stores/notifikasi'
import { modulAktif } from '../app'
import { butirKini, menuTampil } from '../menu'

export function useMenu() {
  const notifikasi = useNotifikasiStore()
  const rute = useRoute()
  const router = useRouter()
  const adaNotifikasi = computed(() => modulAktif('laporan'))

  const tampil = computed(() => menuTampil(router))
  const menu = computed(() => {
    const kini = butirKini(router, tampil.value, rute)
    return tampil.value.map((m) => {
      const anak = m.anak.map((a) => ({ ...a, kini: a.id === kini }))
      return { ...m, anak, kini: m.id === kini || anak.some((a) => a.kini) }
    })
  })
  const labelLonceng = computed(() =>
    notifikasi.belumDibaca ? `Notifikasi, ${notifikasi.belumDibaca} belum dibaca` : 'Notifikasi',
  )

  return { rute, menu, notifikasi, adaNotifikasi, labelLonceng }
}
