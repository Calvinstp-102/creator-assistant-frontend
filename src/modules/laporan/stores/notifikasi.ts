import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, type HalamanNotifikasi } from '../api'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'

export const useNotifikasiStore = defineStore('notifikasi', () => {
  const halaman = ref(1)
  const daftar = ref<Bagian<HalamanNotifikasi>>(awal())
  const isi = pemuat<HalamanNotifikasi>(daftar)
  const belumDibaca = computed(() => daftar.value.isi?.data.belum_dibaca ?? 0)

  const muat = () => isi.muat(() => api.notifikasi(halaman.value))

  /** Dipanggil global/app.vue saat akun berganti. */
  function kosongkan(): void {
    halaman.value = 1
    isi.kosongkan()
  }

  function keHalaman(nilai: number): Promise<void> {
    halaman.value = nilai
    return muat()
  }

  async function tandai(id: string): Promise<void> {
    await api.bacaNotifikasi(id)
    await muat()
  }

  return { daftar, belumDibaca, muat, kosongkan, keHalaman, tandai }
})
