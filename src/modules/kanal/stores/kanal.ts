import { defineStore } from 'pinia'
import { ref } from 'vue'
import { pesanGalat } from '../../../global/api'
import { api, type Kanal } from '../api'

export type Keadaan =
  | { jenis: 'memuat' }
  | { jenis: 'berhasil'; daftar: Kanal[]; diperiksa: string }
  | { jenis: 'gagal'; pesan: string }

export const useKanalStore = defineStore('kanal', () => {
  const keadaan = ref<Keadaan>({ jenis: 'memuat' })

  // Naik tiap diminta atau dikosongkan; jawaban lama (bisa milik akun lain) dibuang.
  let urutan = 0

  async function muat(): Promise<void> {
    const ini = ++urutan
    keadaan.value = { jenis: 'memuat' }
    const hasil = await api.kanal().then(
      ({ data, meta }): Keadaan => ({
        jenis: 'berhasil',
        daftar: data,
        diperiksa: meta.data_sampai,
      }),
      (galat: unknown): Keadaan => ({ jenis: 'gagal', pesan: pesanGalat(galat) }),
    )
    if (ini === urutan) keadaan.value = hasil
  }

  /** Dipanggil global/app.vue saat akun berganti. */
  function kosongkan(): void {
    urutan++
    keadaan.value = { jenis: 'memuat' }
  }

  /** false bila akses di Google perlu dicabut sendiri. */
  async function putus(id: string): Promise<boolean> {
    const { data } = await api.putusKanal(id)
    await muat()
    return data.dicabut_di_google
  }

  return { keadaan, muat, putus, kosongkan }
})
