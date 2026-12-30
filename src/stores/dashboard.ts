import { defineStore } from 'pinia'
import { ref, type Ref } from 'vue'
import {
  api,
  pesanGalat,
  type HalamanVideo,
  type MetaData,
  type Periode,
  type Ringkasan,
  type Sukses,
  type UrutVideo,
} from '../api/klien'

export interface Bagian<T> {
  memuat: boolean
  galat: string
  /** Isi lama dipertahankan selagi memuat ulang agar tampilan tidak melompat. */
  isi: Sukses<T, MetaData> | null
}

const awal = <T>(): Bagian<T> => ({ memuat: true, galat: '', isi: null })

/** Jawaban permintaan lama yang datang belakangan dibuang. */
function pemuat<T>(bagian: Ref<Bagian<T>>) {
  let urutan = 0
  return async (ambil: () => Promise<Sukses<T, MetaData>>) => {
    const ini = ++urutan
    bagian.value = { ...bagian.value, memuat: true, galat: '' }
    const hasil = await ambil().then(
      (isi): Bagian<T> => ({ memuat: false, galat: '', isi }),
      (galat: unknown): Bagian<T> => ({ memuat: false, galat: pesanGalat(galat), isi: null }),
    )
    if (ini === urutan) bagian.value = hasil
  }
}

export const useDashboardStore = defineStore('dashboard', () => {
  const kanalId = ref(0)
  const periode = ref<Periode>(28)
  const urut = ref<UrutVideo>('views')
  const halaman = ref(1)
  const ringkasan = ref<Bagian<Ringkasan>>(awal())
  // Jawaban video tidak memuat periodenya, jadi dicatat dari permintaannya.
  const video = ref<Bagian<HalamanVideo & { periode: Periode }>>(awal())

  const isiRingkasan = pemuat<Ringkasan>(ringkasan)
  const isiVideo = pemuat<HalamanVideo & { periode: Periode }>(video)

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
    await Promise.all([muatRingkasan(), muatVideo()])
  }

  async function pilihPeriode(nilai: Periode): Promise<void> {
    periode.value = nilai
    halaman.value = 1
    await Promise.all([muatRingkasan(), muatVideo()])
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
    buka,
    pilihPeriode,
    pilihUrut,
    keHalaman,
    muatRingkasan,
    muatVideo,
  }
})
