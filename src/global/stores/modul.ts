// Modul dan menu milik akun yang sedang masuk. Dimuat penjaga rute sebelum halaman dibuka.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { pesanGalat } from '../api'
import { api, type ModulMenu } from '../modulApi'

/** Selalu menyala, juga sebelum daftar modul dimuat atau bila gagal dimuat. */
const WAJIB = ['akun', 'kanal']

export const useModulStore = defineStore('modul', () => {
  const isi = ref<ModulMenu | null>(null)
  const memuat = ref(false)
  const galat = ref('')
  /** Alamat yang batal dibuka karena daftar modul gagal dimuat. */
  const tertahan = ref('')

  let pemilik: string | undefined
  /** Naik saat akun berganti; jawaban dari sesi lama dibuang. */
  let sesi = 0
  let berjalan: Promise<void> | undefined

  const menyala = computed(
    () => new Set([...WAJIB, ...(isi.value?.modul ?? []).flatMap((m) => (m.nyala ? m.kode : []))]),
  )
  const nyala = (kode: string) => menyala.value.has(kode)
  const pengelola = computed(() => isi.value?.pengelola ?? false)

  /** Isi akun lain dibuang; akun yang sama tidak memuat ulang. */
  function masukSebagai(id: string | undefined): void {
    if (id === pemilik) return
    pemilik = id
    sesi++
    berjalan = undefined
    isi.value = null
    memuat.value = false
    galat.value = ''
    tertahan.value = ''
  }

  async function ambil(): Promise<void> {
    const ini = sesi
    memuat.value = true
    galat.value = ''
    const hasil = await api.modul().then(
      ({ data }) => ({ data, pesan: '' }),
      (e: unknown) => ({ data: null, pesan: pesanGalat(e) }),
    )
    if (ini !== sesi) return
    berjalan = undefined
    memuat.value = false
    galat.value = hasil.pesan
    if (hasil.data) isi.value = hasil.data
  }

  /** Permintaan yang masih berjalan dipakai bersama. */
  const muat = (): Promise<void> => (berjalan ??= ambil())

  async function pastikan(id: string): Promise<boolean> {
    masukSebagai(id)
    if (!isi.value) await muat()
    return isi.value !== null
  }

  async function atur(id: string, aktif: boolean): Promise<void> {
    const ini = sesi
    const { data } = await api.aturModul(id, aktif)
    if (ini === sesi) isi.value = data
  }

  return {
    isi,
    memuat,
    galat,
    tertahan,
    nyala,
    pengelola,
    masukSebagai,
    muat,
    pastikan,
    atur,
  }
})
