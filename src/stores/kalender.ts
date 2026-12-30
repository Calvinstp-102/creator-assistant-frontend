import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, type Berhalaman, type IsianKalender, type KalenderItem } from '../api/klien'
import { awal, pemuat, type Bagian } from './pemuat'

export const useKalenderStore = defineStore('kalender', () => {
  const halaman = ref(1)
  const daftar = ref<Bagian<Berhalaman<KalenderItem>>>(awal())
  const isi = pemuat<Berhalaman<KalenderItem>>(daftar)

  const muat = () => isi.muat(() => api.kalender(halaman.value))

  function buka(): Promise<void> {
    halaman.value = 1
    isi.kosongkan()
    return muat()
  }

  function keHalaman(nilai: number): Promise<void> {
    halaman.value = nilai
    return muat()
  }

  async function buat(baru: IsianKalender): Promise<void> {
    await api.buatKalender(baru)
    await keHalaman(1)
  }

  async function ubah(id: number, perubahan: Partial<IsianKalender>): Promise<void> {
    await api.ubahKalender(id, perubahan)
    await muat()
  }

  async function hapus(id: number): Promise<void> {
    await api.hapusKalender(id)
    // Item terakhir di halaman terakhir: mundur agar tidak tampil halaman kosong.
    if (daftar.value.isi?.data.items.length === 1 && halaman.value > 1) halaman.value--
    await muat()
  }

  return { daftar, buka, muat, keHalaman, buat, ubah, hapus }
})
