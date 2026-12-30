import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, GalatApi } from '../api/klien'

export type Keadaan =
  { jenis: 'memuat' } | { jenis: 'berhasil'; diperiksa: string } | { jenis: 'gagal'; pesan: string }

export const useStatusStore = defineStore('status', () => {
  const keadaan = ref<Keadaan>({ jenis: 'memuat' })

  async function periksa(): Promise<void> {
    keadaan.value = { jenis: 'memuat' }
    keadaan.value = await api.kesehatan().then(
      ({ meta }): Keadaan => ({ jenis: 'berhasil', diperiksa: meta.data_sampai }),
      (galat: unknown): Keadaan => ({
        jenis: 'gagal',
        pesan: galat instanceof GalatApi ? galat.message : 'Terjadi kesalahan.',
      }),
    )
  }

  return { keadaan, periksa }
})
