import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { modulAktif } from '../../global/app'
import { waktuZona } from '../../global/format'
import { useAkunStore } from '../akun/stores/akun'
import { useDashboardStore } from '../dashboard/stores/dashboard'
import { useKanalTerpilih } from '../dashboard/useKanalTerpilih'

export function useKanal() {
  // Tab Angka milik modul Dashboard, Laporan milik modul Laporan.
  const adaAngka = modulAktif('dashboard')
  const TAB = (
    [
      ['angka', 'Angka', adaAngka],
      ['laporan', 'Laporan mingguan', modulAktif('laporan')],
      ['sambungan', 'Sambungan', true],
    ] as const
  ).filter(([, , aktif]) => aktif)

  const akun = useAkunStore()
  const data = useDashboardStore()
  const route = useRoute()
  const { kanal, daftar, dipilih } = useKanalTerpilih()

  // Tanpa ?tab: hasil izin Google dan akun tanpa kanal langsung ke Sambungan.
  const tab = computed(() => {
    const diminta = TAB.find(([kunci]) => kunci === route.query.tab)?.[0]
    if (diminta) return diminta
    const kosong = kanal.keadaan.jenis === 'berhasil' && kanal.keadaan.daftar.length === 0
    return route.query.hasil || kosong || !adaAngka ? 'sambungan' : 'angka'
  })

  const judul = computed(() => {
    if (tab.value === 'laporan') return 'Laporan mingguan'
    if (tab.value === 'sambungan') return 'Sambungan kanal'
    return dipilih.value ? (dipilih.value.judul ?? 'Kanal tanpa judul') : 'Kanal YouTube'
  })

  const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu)
  const bermasalah = computed(() =>
    daftar.value.filter((k) => k.status !== 'aktif' || k.rekam_gagal),
  )

  onMounted(kanal.muat)

  return { TAB, kanal, data, daftar, dipilih, tab, judul, waktu, bermasalah }
}
