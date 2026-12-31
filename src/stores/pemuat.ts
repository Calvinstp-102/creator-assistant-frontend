import type { Ref } from 'vue'
import { pesanGalat, type Meta, type Sukses } from '../api/klien'

export interface Bagian<T, M = Meta> {
  memuat: boolean
  galat: string
  /** Isi lama dipertahankan selagi memuat ulang agar tampilan tidak melompat. */
  isi: Sukses<T, M> | null
}

export const awal = <T, M = Meta>(): Bagian<T, M> => ({ memuat: true, galat: '', isi: null })

/**
 * Jawaban permintaan lama yang datang belakangan dibuang.
 * simpanIsi: muat ulang yang gagal tidak membuang isi lama.
 */
export function pemuat<T, M = Meta>(bagian: Ref<Bagian<T, M>>, simpanIsi = false) {
  let urutan = 0
  const muat = async (ambil: () => Promise<Sukses<T, M>>): Promise<void> => {
    const ini = ++urutan
    bagian.value = { ...bagian.value, memuat: true, galat: '' }
    const hasil = await ambil().then(
      (isi): Bagian<T, M> => ({ memuat: false, galat: '', isi }),
      (galat: unknown): Bagian<T, M> => ({
        memuat: false,
        galat: pesanGalat(galat),
        isi: simpanIsi ? bagian.value.isi : null,
      }),
    )
    if (ini === urutan) bagian.value = hasil
  }
  /** Buang isi dan jawaban yang masih ditunggu, misalnya saat ganti akun. */
  const kosongkan = () => {
    urutan++
    bagian.value = awal()
  }
  return { muat, kosongkan }
}
