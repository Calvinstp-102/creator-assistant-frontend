import { defineStore } from 'pinia'
import { ref } from 'vue'
import { type Berhalaman, type KalenderItem } from '../../../global/api'
import {
  api,
  ambilRentang,
  type BulanKalender,
  type IsianKalender,
  type Tunggakan,
  type UbahanKalender,
} from '../api'
import { rentangPapan, seninDari } from '../../../global/jadwal'
import { useDrafStore } from '../../episode/stores/draf'
import { useEpisodeStore } from '../../episode/stores/episode'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'

export const useKalenderStore = defineStore('kalender', () => {
  const episode = useEpisodeStore()
  const draf = useDrafStore()
  const halaman = ref(1)
  const daftar = ref<Bagian<Berhalaman<KalenderItem>>>(awal())
  const isi = pemuat<Berhalaman<KalenderItem>>(daftar)
  /** Senin minggu yang tampil (YYYY-MM-DD); yang diambil juga mencakup bulan kalendernya. */
  const awalPapan = ref('')
  const papan = ref<Bagian<BulanKalender>>(awal())
  const isiPapan = pemuat<BulanKalender>(papan)
  const tunggakan = ref<Bagian<Tunggakan>>(awal())
  const isiTunggakan = pemuat<Tunggakan>(tunggakan)
  /** Halaman 1 daftar, diambil terpisah selagi halaman lain tampil. */
  const pertama = ref<Bagian<Berhalaman<KalenderItem>>>(awal())
  const isiPertama = pemuat<Berhalaman<KalenderItem>>(pertama)
  /** Item terakhir yang diubah dari mana pun, agar form ubah tidak menyimpan nilai lama. */
  const terubah = ref<KalenderItem | null>(null)

  /** Episode dihapus dari halamannya: Jadwal mengambil fokus saat terbuka. */
  const fokusJadwal = ref(false)

  async function muat(): Promise<void> {
    const lain = halaman.value > 1 ? isiPertama.muat(() => api.kalender(1)) : undefined
    await Promise.all([isi.muat(() => api.kalender(halaman.value)), lain])
  }
  async function muatPapan(): Promise<void> {
    if (!awalPapan.value) return
    await Promise.all([
      isiPapan.muat(() => {
        const rentang = rentangPapan(awalPapan.value)
        return ambilRentang(rentang.awal, rentang.jumlah)
      }),
      isiTunggakan.muat(() => api.tertunggak()),
    ])
  }
  /** Halaman Jadwal belum pernah dibuka: tidak ada yang disegarkan, ia memuat sendiri nanti. */
  const segarkan = async () => {
    if (awalPapan.value) await Promise.all([muat(), muatPapan()])
  }

  /** Dipanggil global/app.vue saat akun berganti. */
  function kosongkan(): void {
    halaman.value = 1
    awalPapan.value = ''
    isi.kosongkan()
    isiPapan.kosongkan()
    isiTunggakan.kosongkan()
    isiPertama.kosongkan()
    terubah.value = null
  }

  function bukaPapan(awalBaru: string): Promise<void> {
    awalPapan.value = awalBaru
    isiPapan.kosongkan()
    return muatPapan()
  }

  /** Dibuka pada minggu yang memuat hari ini. */
  async function buka(hariIni: string): Promise<void> {
    kosongkan()
    await Promise.all([muat(), bukaPapan(seninDari(hariIni))])
  }

  function keHalaman(nilai: number): Promise<void> {
    halaman.value = nilai
    return muat()
  }

  async function buat(baru: IsianKalender): Promise<void> {
    await api.buatKalender(baru)
    halaman.value = 1
    await segarkan()
  }

  async function ubah(id: string, perubahan: UbahanKalender): Promise<void> {
    const { data } = await api.ubahKalender(id, perubahan)
    episode.perbarui(data)
    terubah.value = data
    await segarkan()
  }

  async function hapus(id: string): Promise<void> {
    await api.hapusKalender(id)
    if (episode.item?.id === id) episode.tutup()
    draf.buang(id)
    // Item terakhir di halaman terakhir: mundur agar tidak tampil halaman kosong.
    const items = daftar.value.isi?.data.items
    if (items?.length === 1 && items[0]?.id === id && halaman.value > 1) halaman.value--
    await segarkan()
  }

  return {
    daftar,
    awalPapan,
    papan,
    tunggakan,
    pertama,
    terubah,
    fokusJadwal,
    buka,
    bukaPapan,
    muat,
    muatPapan,
    kosongkan,
    keHalaman,
    buat,
    ubah,
    hapus,
  }
})
