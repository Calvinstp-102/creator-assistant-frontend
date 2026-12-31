import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  api,
  type Berhalaman,
  type BulanKalender,
  type IsianKalender,
  type KalenderItem,
  type UbahanKalender,
} from '../api/klien'
import { ambilRentang, tambahHari } from '../jadwal'
import { useDrafStore } from './draf'
import { useEpisodeStore } from './episode'
import { awal, pemuat, type Bagian } from './pemuat'

export const HARI_PAPAN = 22
export const HARI_SEBELUM = 5

export const useKalenderStore = defineStore('kalender', () => {
  const episode = useEpisodeStore()
  const draf = useDrafStore()
  const halaman = ref(1)
  const daftar = ref<Bagian<Berhalaman<KalenderItem>>>(awal())
  const isi = pemuat<Berhalaman<KalenderItem>>(daftar)
  /** Tanggal pertama di papan (YYYY-MM-DD). */
  const awalPapan = ref('')
  const papan = ref<Bagian<BulanKalender>>(awal())
  const isiPapan = pemuat<BulanKalender>(papan)

  const muat = () => isi.muat(() => api.kalender(halaman.value))
  const muatPapan = () => isiPapan.muat(() => ambilRentang(awalPapan.value, HARI_PAPAN))
  const segarkan = async () => void (await Promise.all([muat(), muatPapan()]))

  /** Dipanggil App.vue saat akun berganti. */
  function kosongkan(): void {
    halaman.value = 1
    awalPapan.value = ''
    isi.kosongkan()
    isiPapan.kosongkan()
  }

  function bukaPapan(awalBaru: string): Promise<void> {
    awalPapan.value = awalBaru
    isiPapan.kosongkan()
    return muatPapan()
  }

  /** Papan dibuka dengan beberapa hari sebelum hari ini agar yang baru lewat terlihat. */
  async function buka(hariIni: string): Promise<void> {
    kosongkan()
    await Promise.all([muat(), bukaPapan(tambahHari(hariIni, -HARI_SEBELUM))])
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

  async function ubah(id: number, perubahan: UbahanKalender): Promise<void> {
    const { data } = await api.ubahKalender(id, perubahan)
    episode.perbarui(data)
    await segarkan()
  }

  async function hapus(id: number): Promise<void> {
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
