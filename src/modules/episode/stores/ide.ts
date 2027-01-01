import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { api, type HalamanIde, type IsianIde, type SaringanIde } from '../api'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'

export const useIdeStore = defineStore('ide', () => {
  const status = ref<SaringanIde>('aktif')
  const halaman = ref(1)
  const daftar = ref<Bagian<HalamanIde>>(awal())
  const isi = pemuat<HalamanIde>(daftar)
  /** Jumlah per tab; disimpan terpisah agar tab tetap ada selagi daftar dimuat atau gagal. */
  const jumlah = ref<HalamanIde['jumlah'] | null>(null)
  watch(
    () => daftar.value.isi,
    (baru) => {
      if (baru) jumlah.value = baru.data.jumlah
    },
  )

  const muat = () => isi.muat(() => api.ide(status.value, halaman.value))

  /** Dipanggil global/app.vue saat akun berganti. */
  function kosongkan(): void {
    status.value = 'aktif'
    halaman.value = 1
    jumlah.value = null
    isi.kosongkan()
  }

  function keHalaman(nilai: number): Promise<void> {
    halaman.value = nilai
    return muat()
  }

  /** Daftar tab lain dibuang agar tidak sempat tampil di tab yang baru. */
  function pilihStatus(nilai: SaringanIde): Promise<void> {
    if (nilai !== status.value) isi.kosongkan()
    status.value = nilai
    return keHalaman(1)
  }

  /** Ide keluar dari tab ini: bila ia satu-satunya di halaman terakhir, mundur dulu. */
  function muatTanpa(id: string): Promise<void> {
    const items = daftar.value.isi?.data.items
    if (items?.length === 1 && items[0]?.id === id && halaman.value > 1) halaman.value--
    return muat()
  }

  async function buat(baru: IsianIde): Promise<void> {
    await api.buatIde(baru)
    await pilihStatus('aktif')
  }

  async function ubah(
    id: string,
    perubahan: Partial<IsianIde> & { status?: SaringanIde },
  ): Promise<void> {
    await api.ubahIde(id, perubahan)
    await (perubahan.status ? muatTanpa(id) : muat())
  }

  async function hapus(id: string): Promise<void> {
    await api.hapusIde(id)
    await muatTanpa(id)
  }

  async function jadikanEpisode(id: string, jadwal: string | null): Promise<void> {
    await api.jadikanEpisode(id, jadwal)
    await muatTanpa(id)
  }

  return {
    status,
    daftar,
    jumlah,
    muat,
    kosongkan,
    keHalaman,
    pilihStatus,
    buat,
    ubah,
    hapus,
    jadikanEpisode,
  }
})
