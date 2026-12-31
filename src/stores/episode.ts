import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  api,
  pesanGalat,
  type AngkaEpisode,
  type HalamanVideo,
  type Kanal,
  type KalenderItem,
  type MetaData,
  type Tahap,
} from '../api/klien'
import { awal, pemuat, type Bagian } from './pemuat'

/** Detail satu episode kalender: persiapan, pilihan video, dan angka sesudah terbit. */
export const useEpisodeStore = defineStore('episode', () => {
  const item = ref<KalenderItem | null>(null)
  const tahap = ref<Bagian<{ items: Tahap[] }>>(awal())
  const angka = ref<Bagian<AngkaEpisode, MetaData>>(awal())
  const kanal = ref<Bagian<Kanal[]>>(awal())
  const video = ref<Bagian<HalamanVideo, MetaData>>(awal())
  const isiTahap = pemuat<{ items: Tahap[] }>(tahap)
  const isiAngka = pemuat<AngkaEpisode, MetaData>(angka)
  const isiKanal = pemuat<Kanal[]>(kanal)
  const isiVideo = pemuat<HalamanVideo, MetaData>(video)

  const memilih = ref(false)
  const kanalId = ref<string | null>(null)
  const sibuk = ref(false)
  const galat = ref('')
  // Naik tiap episode dibuka atau ditutup; hasil aksi episode lama dibuang.
  let sesi = 0

  async function muatTahap(): Promise<void> {
    const id = item.value?.id
    if (id !== undefined) await isiTahap.muat(() => api.tahap(id))
  }

  async function muatAngka(): Promise<void> {
    const id = item.value?.id
    if (id !== undefined && item.value?.status === 'terbit') {
      await isiAngka.muat(() => api.angkaEpisode(id))
    }
  }

  function tutup(): void {
    sesi++
    item.value = null
    memilih.value = false
    kanalId.value = null
    sibuk.value = false
    galat.value = ''
    isiTahap.kosongkan()
    isiAngka.kosongkan()
    isiKanal.kosongkan()
    isiVideo.kosongkan()
  }

  async function buka(baru: KalenderItem): Promise<void> {
    if (item.value?.id === baru.id) return perbarui(baru)
    tutup()
    item.value = baru
    await Promise.all([muatTahap(), muatAngka()])
  }

  /** Item yang dibuka diubah: tenggat bisa ikut bergeser, video bisa berganti. */
  async function perbarui(baru: KalenderItem): Promise<void> {
    if (item.value?.id !== baru.id) return
    item.value = baru
    if (baru.status !== 'terbit') {
      memilih.value = false
      isiAngka.kosongkan()
    }
    await Promise.all([muatTahap(), muatAngka()])
  }

  /** true bila berhasil dan episode yang sama masih terbuka. */
  async function jalankan(aksi: () => Promise<unknown>): Promise<boolean> {
    if (sibuk.value) return false
    const ini = sesi
    sibuk.value = true
    galat.value = ''
    const berhasil = await aksi().then(
      () => ini === sesi,
      (e: unknown) => {
        if (ini === sesi) galat.value = pesanGalat(e)
        return false
      },
    )
    if (ini === sesi) sibuk.value = false
    return berhasil
  }

  async function muatVideo(halaman = 1): Promise<void> {
    const id = kanalId.value
    if (id !== null) await isiVideo.muat(() => api.video(id, 28, 'terbit_pada', halaman))
  }

  async function pilihKanal(id: string): Promise<void> {
    kanalId.value = id
    isiVideo.kosongkan()
    await muatVideo()
  }

  async function bukaPilihan(): Promise<void> {
    const ini = sesi
    memilih.value = true
    await isiKanal.muat(() => api.kanal())
    const pertama = kanal.value.isi?.data[0]
    if (ini === sesi && pertama) await pilihKanal(kanalId.value ?? pertama.id)
  }

  return {
    item,
    tahap,
    angka,
    kanal,
    video,
    memilih,
    kanalId,
    sibuk,
    galat,
    buka,
    tutup,
    kosongkan: tutup,
    perbarui,
    jalankan,
    muatTahap,
    muatAngka,
    muatVideo,
    pilihKanal,
    bukaPilihan,
  }
})
