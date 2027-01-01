import { defineStore } from 'pinia'
import { ref } from 'vue'
import { type Berhalaman, type MetaData } from '../../../global/api'
import { api, type Laporan } from '../api'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'

export const useLaporanStore = defineStore('laporan', () => {
  const halaman = ref(1)
  const daftar = ref<Bagian<Berhalaman<Laporan>, MetaData>>(awal())
  const isi = pemuat<Berhalaman<Laporan>, MetaData>(daftar)

  const muat = () => isi.muat(() => api.laporan(halaman.value))

  /** Halaman dibuka lagi: data sebelumnya (bisa milik akun lain) tidak boleh ikut tampil. */
  function buka(): Promise<void> {
    halaman.value = 1
    isi.kosongkan()
    return muat()
  }

  /** Dipanggil global/app.vue saat akun berganti. */
  function kosongkan(): void {
    halaman.value = 1
    isi.kosongkan()
  }

  function keHalaman(nilai: number): Promise<void> {
    halaman.value = nilai
    return muat()
  }

  return { daftar, buka, muat, keHalaman, kosongkan }
})
