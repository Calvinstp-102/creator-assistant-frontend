import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, pesanGalat, type Kanal } from '../api/klien'

export type Keadaan =
  | { jenis: 'memuat' }
  | { jenis: 'berhasil'; daftar: Kanal[]; diperiksa: string }
  | { jenis: 'gagal'; pesan: string }

export const useKanalStore = defineStore('kanal', () => {
  const keadaan = ref<Keadaan>({ jenis: 'memuat' })

  async function muat(): Promise<void> {
    keadaan.value = { jenis: 'memuat' }
    keadaan.value = await api.kanal().then(
      ({ data, meta }): Keadaan => ({
        jenis: 'berhasil',
        daftar: data,
        diperiksa: meta.data_sampai,
      }),
      (galat: unknown): Keadaan => ({ jenis: 'gagal', pesan: pesanGalat(galat) }),
    )
  }

  /** false bila akses di Google perlu dicabut sendiri. */
  async function putus(id: number): Promise<boolean> {
    const { data } = await api.putusKanal(id)
    await muat()
    return data.dicabut_di_google
  }

  return { keadaan, muat, putus }
})
