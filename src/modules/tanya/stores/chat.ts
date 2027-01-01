import { defineStore } from 'pinia'
import { ref } from 'vue'
import { GalatApi, pesanGalat, type Berhalaman, type Kuota } from '../../../global/api'
import { api, type Percakapan, type Pesan } from '../api'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'

export interface GalatChat {
  kode: string
  pesan: string
}

const galatChat = (e: unknown): GalatChat => ({
  kode: e instanceof GalatApi ? e.kode : '',
  pesan: pesanGalat(e),
})

export const useChatStore = defineStore('chat', () => {
  const halaman = ref(1)
  const daftar = ref<Bagian<Berhalaman<Percakapan>>>(awal())
  const pesan = ref<Bagian<{ items: Pesan[] }>>(awal())
  const kuota = ref<Bagian<Kuota>>(awal())
  const isiDaftar = pemuat<Berhalaman<Percakapan>>(daftar)
  const isiPesan = pemuat<{ items: Pesan[] }>(pesan)
  const isiKuota = pemuat<Kuota>(kuota)

  /** id percakapan yang sedang dibuka. */
  const dipilih = ref<string | null>(null)
  /** id percakapan yang menunggu jawaban; hanya satu kiriman sekaligus. */
  const mengirim = ref<string | null>(null)
  const draf = ref<Record<string, string>>({})
  /** Isian dari halaman lain yang belum punya percakapan; tidak pernah dikirim sendiri. */
  const titipan = ref('')
  const galatKirim = ref<Record<string, GalatChat | undefined>>({})
  /** Galat buat atau hapus percakapan. */
  const galatAksi = ref<GalatChat | null>(null)
  const sibuk = ref(false)
  // Naik tiap ganti akun; hasil permintaan akun lama dibuang.
  let sesi = 0

  const muatDaftar = () => isiDaftar.muat(() => api.percakapan(halaman.value))
  const muatKuota = () => isiKuota.muat(() => api.kuota())

  async function muatPesan(): Promise<void> {
    const id = dipilih.value
    if (id !== null) await isiPesan.muat(() => api.pesan(id))
  }

  /** Dipanggil global/app.vue saat akun berganti. */
  function kosongkan(): void {
    sesi++
    halaman.value = 1
    dipilih.value = null
    mengirim.value = null
    draf.value = {}
    titipan.value = ''
    galatKirim.value = {}
    galatAksi.value = null
    sibuk.value = false
    isiDaftar.kosongkan()
    isiPesan.kosongkan()
    isiKuota.kosongkan()
  }

  async function segarkan(): Promise<void> {
    galatAksi.value = null
    await Promise.all([muatDaftar(), muatKuota(), muatPesan()])
  }

  function keHalaman(nilai: number): Promise<void> {
    halaman.value = nilai
    return muatDaftar()
  }

  function pilih(id: string | null): Promise<void> {
    if (id === dipilih.value) return Promise.resolve()
    dipilih.value = id
    if (id !== null && titipan.value && !draf.value[id]) {
      draf.value[id] = titipan.value
      titipan.value = ''
    }
    isiPesan.kosongkan()
    return muatPesan()
  }

  /** Mengisi kotak pertanyaan tanpa membuat percakapan atau mengirim. */
  function titipkan(isi: string): void {
    void pilih(null)
    titipan.value = isi
  }

  /** Membuat percakapan untuk titipan lalu mengirimnya. */
  async function kirimTitipan(): Promise<void> {
    const isi = titipan.value
    await buat()
    // Gagal dibuat, atau pengguna sudah pindah percakapan: jangan kirim apa pun.
    if (dipilih.value !== null && draf.value[dipilih.value] === isi) await kirim()
  }

  async function buat(): Promise<void> {
    if (sibuk.value) return
    const ini = sesi
    sibuk.value = true
    galatAksi.value = null
    await api.buatPercakapan().then(
      async ({ data }) => {
        if (ini !== sesi) return
        void pilih(data.id)
        await keHalaman(1)
      },
      (e: unknown) => {
        if (ini === sesi) galatAksi.value = galatChat(e)
      },
    )
    if (ini === sesi) sibuk.value = false
  }

  /** true bila terhapus. */
  async function hapus(id: string): Promise<boolean> {
    if (sibuk.value) return false
    const ini = sesi
    sibuk.value = true
    galatAksi.value = null
    const berhasil = await api.hapusPercakapan(id).then(
      () => ini === sesi,
      (e: unknown) => {
        if (ini === sesi) galatAksi.value = galatChat(e)
        return false
      },
    )
    if (berhasil) {
      if (dipilih.value === id) void pilih(null)
      delete draf.value[id]
      delete galatKirim.value[id]
      // Item terakhir di halaman terakhir: mundur agar tidak tampil halaman kosong.
      if (daftar.value.isi?.data.items.length === 1 && halaman.value > 1) halaman.value--
      await muatDaftar()
    }
    if (ini === sesi) sibuk.value = false
    return berhasil
  }

  async function kirim(): Promise<void> {
    const id = dipilih.value
    if (id === null || mengirim.value !== null) return
    const isi = (draf.value[id] ?? '').trim()
    if (!isi) return

    const ini = sesi
    mengirim.value = id
    delete galatKirim.value[id]
    await api.kirimPesan(id, isi).then(
      ({ data, meta }) => {
        if (ini !== sesi) return
        delete draf.value[id]
        kuota.value = { memuat: false, galat: '', isi: { data: data.kuota, meta } }
        void muatDaftar()
        if (dipilih.value !== id) return
        const lama = pesan.value
        // Riwayat masih dimuat atau gagal: ambil ulang agar tidak ada yang terlewat.
        if (lama.memuat || !lama.isi) return void muatPesan()
        const baru = [data.pertanyaan, data.jawaban]
        const items = lama.isi.data.items.filter((p) => !baru.some((b) => b.id === p.id))
        pesan.value = { ...lama, isi: { meta, data: { items: [...items, ...baru] } } }
      },
      (e: unknown) => {
        if (ini !== sesi) return
        const galat = galatChat(e)
        galatKirim.value[id] = galat
        void muatKuota()
        // Koneksi putus atau kelamaan: server mungkin tetap menyimpannya.
        if (['jaringan', 'batas_waktu', 'galat_server'].includes(galat.kode)) {
          if (dipilih.value === id) void muatPesan()
        }
      },
    )
    if (ini === sesi) mengirim.value = null
  }

  return {
    daftar,
    pesan,
    kuota,
    dipilih,
    mengirim,
    draf,
    titipan,
    titipkan,
    kirimTitipan,
    galatKirim,
    galatAksi,
    sibuk,
    muatDaftar,
    muatPesan,
    muatKuota,
    kosongkan,
    segarkan,
    keHalaman,
    pilih,
    buat,
    hapus,
    kirim,
  }
})
