import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  api,
  type HalamanVideo,
  type MetaData,
  type Periode,
  type Ringkasan,
  type UrutVideo,
} from '../api/klien'
import { awal, pemuat, type Bagian } from './pemuat'

export const useDashboardStore = defineStore('dashboard', () => {
  const kanalId = ref(0)
  const periode = ref<Periode>(28)
  const urut = ref<UrutVideo>('views')
  const halaman = ref(1)
  const ringkasan = ref<Bagian<Ringkasan, MetaData>>(awal())
  // Jawaban video tidak memuat periodenya, jadi dicatat dari permintaannya.
  const video = ref<Bagian<HalamanVideo & { periode: Periode }, MetaData>>(awal())

  /** Video menurut tanggal terbit, hanya untuk menandai hari terbit di grafik. */
  const terbaru = ref<Bagian<HalamanVideo, MetaData>>(awal())
  const { muat: isiTerbaru } = pemuat<HalamanVideo, MetaData>(terbaru)
  const muatTerbaru = () =>
    isiTerbaru(() => api.video(kanalId.value, periode.value, 'terbit_pada', 1))

  const { muat: isiRingkasan } = pemuat<Ringkasan, MetaData>(ringkasan)
  const { muat: isiVideo } = pemuat<HalamanVideo & { periode: Periode }, MetaData>(video)

  const muatRingkasan = () => isiRingkasan(() => api.ringkasan(kanalId.value, periode.value))
  const muatVideo = () => {
    const diminta = periode.value
    return isiVideo(async () => {
      const jawaban = await api.video(kanalId.value, diminta, urut.value, halaman.value)
      return { ...jawaban, data: { ...jawaban.data, periode: diminta } }
    })
  }

  /** Ganti kanal atau halaman dibuka lagi: data sebelumnya tidak boleh ikut tampil. */
  async function buka(id: number): Promise<void> {
    kanalId.value = id
    halaman.value = 1
    ringkasan.value = awal()
    video.value = awal()
    terbaru.value = awal()
    await Promise.all([muatTerbaru(), muatRingkasan(), muatVideo()])
  }

  async function pilihPeriode(nilai: Periode): Promise<void> {
    periode.value = nilai
    halaman.value = 1
    await Promise.all([muatTerbaru(), muatRingkasan(), muatVideo()])
  }

  async function pilihUrut(nilai: UrutVideo): Promise<void> {
    urut.value = nilai
    halaman.value = 1
    await muatVideo()
  }

  async function keHalaman(nilai: number): Promise<void> {
    halaman.value = nilai
    await muatVideo()
  }

  return {
    kanalId,
    periode,
    urut,
    halaman,
    ringkasan,
    video,
    terbaru,
    buka,
    pilihPeriode,
    pilihUrut,
    keHalaman,
    muatRingkasan,
    muatVideo,
  }
})
