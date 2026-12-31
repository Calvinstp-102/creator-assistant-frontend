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
import { useDrafStore } from './draf'
import { useEpisodeStore } from './episode'
import { awal, pemuat, type Bagian } from './pemuat'

export const useKalenderStore = defineStore('kalender', () => {
  const episode = useEpisodeStore()
  const draf = useDrafStore()
  const halaman = ref(1)
  const daftar = ref<Bagian<Berhalaman<KalenderItem>>>(awal())
  const isi = pemuat<Berhalaman<KalenderItem>>(daftar)
  /** YYYY-MM yang sedang dibuka. */
  const bulan = ref('')
  const sebulan = ref<Bagian<BulanKalender>>(awal())
  const isiBulan = pemuat<BulanKalender>(sebulan)

  const muat = () => isi.muat(() => api.kalender(halaman.value))
  const muatBulan = () => isiBulan.muat(() => api.kalenderBulan(bulan.value))
  const segarkan = async () => void (await Promise.all([muat(), muatBulan()]))

  /** Dipanggil App.vue saat akun berganti. */
  function kosongkan(): void {
    halaman.value = 1
    bulan.value = ''
    isi.kosongkan()
    isiBulan.kosongkan()
  }

  function bukaBulan(nilai: string): Promise<void> {
    bulan.value = nilai
    isiBulan.kosongkan()
    return muatBulan()
  }

  async function buka(bulanAwal: string): Promise<void> {
    kosongkan()
    await Promise.all([muat(), bukaBulan(bulanAwal)])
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
    bulan,
    sebulan,
    buka,
    bukaBulan,
    muat,
    muatBulan,
    kosongkan,
    keHalaman,
    buat,
    ubah,
    hapus,
  }
})
