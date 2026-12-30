import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, type Berhalaman, type Ide, type IsianIde } from '../api/klien'
import { awal, pemuat, type Bagian } from './pemuat'

export const useIdeStore = defineStore('ide', () => {
  const halaman = ref(1)
  const daftar = ref<Bagian<Berhalaman<Ide>>>(awal())
  const isi = pemuat<Berhalaman<Ide>>(daftar)

  const muat = () => isi.muat(() => api.ide(halaman.value))

  /** Dipanggil App.vue saat akun berganti. */
  function kosongkan(): void {
    halaman.value = 1
    isi.kosongkan()
  }

  function keHalaman(nilai: number): Promise<void> {
    halaman.value = nilai
    return muat()
  }

  async function buat(baru: IsianIde): Promise<void> {
    await api.buatIde(baru)
    await keHalaman(1)
  }

  async function ubah(
    id: number,
    perubahan: Partial<IsianIde> & { status?: 'aktif' | 'arsip' },
  ): Promise<void> {
    await api.ubahIde(id, perubahan)
    await muat()
  }

  async function hapus(id: number): Promise<void> {
    await api.hapusIde(id)
    // Item terakhir di halaman terakhir: mundur agar tidak tampil halaman kosong.
    const items = daftar.value.isi?.data.items
    if (items?.length === 1 && items[0]?.id === id && halaman.value > 1) halaman.value--
    await muat()
  }

  async function jadikanEpisode(id: number, jadwal: string | null): Promise<void> {
    await api.jadikanEpisode(id, jadwal)
    await muat()
  }

  return { daftar, muat, kosongkan, keHalaman, buat, ubah, hapus, jadikanEpisode }
})
