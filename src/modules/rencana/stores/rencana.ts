import { defineStore } from 'pinia'
import { ref } from 'vue'
import { GalatApi, pesanGalat } from '../../../global/api'
import { api, type KeadaanRencana, type Usulan } from '../api'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'

export type Baris = Usulan & { kunci: number }

const PESAN: Record<string, string> = {
  sudah_disetujui:
    'Rencana minggu ini sudah disetujui, jadi tidak bisa dibuat atau disetujui lagi.',
  minggu_penuh: 'Minggu depan sudah penuh di kalender, jadi tidak ada usul yang dibuat.',
  kuota_habis: 'Kesempatan membuat usul untuk minggu ini sudah habis.',
  batas_biaya: 'Batas biaya AI sudah tercapai, jadi usul baru belum bisa dibuat.',
  ai_tidak_tersedia: 'Layanan AI sedang tidak tersedia. Coba lagi nanti.',
  usul_gagal: 'Usul tidak berhasil dibuat. Usul sebelumnya, bila ada, tidak berubah.',
}

const pesanRencana = (e: unknown) => (e instanceof GalatApi && PESAN[e.kode]) || pesanGalat(e)

export const useRencanaStore = defineStore('rencana', () => {
  const keadaan = ref<Bagian<KeadaanRencana>>(awal())
  const isi = pemuat<KeadaanRencana>(keadaan)

  /** Salinan usulan yang boleh diubah atau dibuang sebelum disetujui. */
  const draf = ref<Baris[]>([])
  /** Permintaan yang sedang berjalan; disimpan di sini agar tidak ganda setelah pindah halaman. */
  const mengirim = ref<'buat' | 'setujui' | null>(null)
  const galat = ref('')
  // Isi server yang menjadi asal draf: ubahan pengguna bertahan selama isi ini sama.
  let asal = ''
  // Naik tiap ganti akun; hasil permintaan akun lama dibuang.
  let sesi = 0

  function salin(): void {
    const data = keadaan.value.isi?.data
    if (!data) return
    const baru = JSON.stringify([data.minggu, data.rencana])
    if (baru === asal) return
    asal = baru
    draf.value = (data.rencana?.usulan ?? []).map((u, kunci) => ({ ...u, kunci }))
  }

  async function muat(): Promise<void> {
    await isi.muat(() => api.rencana())
    salin()
  }

  /** Dipanggil global/app.vue saat akun berganti. */
  function kosongkan(): void {
    sesi++
    asal = ''
    draf.value = []
    mengirim.value = null
    galat.value = ''
    isi.kosongkan()
  }

  async function buat(): Promise<void> {
    if (mengirim.value) return
    const ini = sesi
    mengirim.value = 'buat'
    galat.value = ''
    try {
      const hasil = await api.buatRencana()
      if (ini !== sesi) return
      asal = ''
      await isi.muat(() => Promise.resolve(hasil))
      salin()
    } catch (e) {
      if (ini !== sesi) return
      galat.value = pesanRencana(e)
      // Sisa kesempatan bisa berubah, dan server mungkin tetap menyimpan usulnya.
      await muat()
    } finally {
      if (ini === sesi) mengirim.value = null
    }
  }

  async function setujui(): Promise<void> {
    const id = keadaan.value.isi?.data.rencana?.id
    if (mengirim.value || id === undefined || !draf.value.length) return
    const ini = sesi
    mengirim.value = 'setujui'
    galat.value = ''
    try {
      await api.setujuiRencana(
        id,
        draf.value.map(({ tanggal, judul, ide_id }) => ({ tanggal, judul: judul.trim(), ide_id })),
      )
    } catch (e) {
      if (ini !== sesi) return
      galat.value = pesanRencana(e)
    }
    if (ini !== sesi) return
    await muat()
    if (ini === sesi) mengirim.value = null
  }

  const buang = (kunci: number) => {
    draf.value = draf.value.filter((b) => b.kunci !== kunci)
  }

  return { keadaan, draf, mengirim, galat, muat, kosongkan, buat, setujui, buang }
})
