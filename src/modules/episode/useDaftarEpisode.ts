// Daftar semua episode. Memakai store kalender yang sama dengan halaman Kalender.
import { computed, onMounted, ref } from 'vue'
import type { KalenderItem } from '../../global/api'
import { gabung, hariIniDi, strip, tandaEpisode, type Tanda } from '../../global/jadwal'
import { useAkunStore } from '../akun/stores/akun'
import { useKalenderStore } from '../rencana/stores/kalender'

const tanggal = (i: KalenderItem) => i.terbit_pada ?? i.jadwal_pada

export function useDaftarEpisode() {
  const data = useKalenderStore()
  const akun = useAkunStore()
  const menambah = ref(false)

  const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))

  /** Daftar dari server tidak memuat tahap; yang di sekitar hari ini dan yang telat diambil dari kalender. */
  const tahap = computed(
    () =>
      new Map(
        gabung(data.papan.isi?.data.items ?? [], data.tunggakan.isi?.data.items ?? []).map((i) => [
          i.id,
          i.tahap,
        ]),
      ),
  )
  const galatTahap = computed(() => data.papan.galat || data.tunggakan.galat)

  /** Pengelompokan dan urutan hanya di dalam halaman yang tampil; halamannya dari server. */
  const kelompok = computed(() => {
    const items = data.daftar.isi?.data.items ?? []
    const akhir = '9999'
    return [
      {
        kunci: 'dikerjakan',
        judul: 'Sedang dikerjakan',
        aksi: 'Lanjutkan',
        items: items
          .filter((i) => i.status === 'ide' || i.status === 'dijadwalkan')
          .sort((a, b) => (tanggal(a) ?? akhir).localeCompare(tanggal(b) ?? akhir)),
      },
      {
        kunci: 'terbit',
        judul: 'Sudah terbit',
        aksi: 'Lihat data',
        items: items
          .filter((i) => i.status === 'terbit')
          .sort((a, b) => (tanggal(b) ?? '').localeCompare(tanggal(a) ?? '')),
      },
      {
        kunci: 'batal',
        judul: 'Batal',
        aksi: 'Buka',
        items: items.filter((i) => i.status === 'batal'),
      },
    ].filter((k) => k.items.length)
  })

  /** Tanpa yang mendesak, episode terjadwal menyebut tahap berikutnya. */
  function tanda(item: KalenderItem): Tanda {
    const lengkap = { ...item, tahap: tahap.value.get(item.id) ?? [] }
    const hasil = tandaEpisode(lengkap, hariIni.value)
    if (item.status !== 'dijadwalkan' || hasil.nada !== 'soft') return hasil
    const berikut = strip(lengkap, hariIni.value).sel.find(
      (s) => s.keadaan === 'biasa' && s.kunci !== 'terbit',
    )
    return berikut ? { ...hasil, teks: berikut.nama } : hasil
  }

  onMounted(() => data.buka(hariIni.value))

  return { data, menambah, hariIni, galatTahap, kelompok, tanda }
}
