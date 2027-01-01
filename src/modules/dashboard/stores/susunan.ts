// Susunan widget milik pengguna. Ubahan dikumpulkan di draf dan baru dikirim saat Selesai;
// draf tetap ada bila simpan gagal atau pengguna pindah halaman dulu; hilang bila sesi habis.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { pesanGalat } from '../../../global/api'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'
import { desain } from '../../../global/tema'
import { api, type LebarWidget, type SusunanWidget, type Widget } from '../api'
import { susunanDatar } from '../susunan'
import { bersih, MAKS_WIDGET, modulnyaAktif } from '../widget'

/** Kunci hanya untuk layar: widget buatan tidak punya id. */
export type WidgetLayar = Widget & { kunci: string }

const beriKunci = (daftar: Widget[]): WidgetLayar[] =>
  daftar.map((w, i) => ({ ...w, kunci: w.jenis === 'buatan' ? `buatan-${i}` : w.jenis }))

const teks = (daftar: Widget[] | null) => JSON.stringify(daftar?.map(bersih) ?? null)

export const useSusunanStore = defineStore('susunan-widget', () => {
  const bagian = ref<Bagian<SusunanWidget>>(awal())
  const { muat: isiBagian, kosongkan: buangBagian } = pemuat<SusunanWidget>(bagian, true)

  const mengatur = ref(false)
  /** null: bawaan desain. */
  const draf = ref<WidgetLayar[] | null>(null)
  const menyimpan = ref(false)
  const galat = ref('')
  let sesi = 0
  let nomorBaru = 0

  const tersimpan = computed(() => bagian.value.isi?.data.isi ?? null)
  /** Tanpa susunan tersimpan yang pasti, mengatur bisa menimpa susunan yang tidak terlihat. */
  const siap = computed(() => bagian.value.isi !== null && !bagian.value.memuat)
  const berubah = computed(() => mengatur.value && teks(draf.value) !== teks(tersimpan.value))

  /** Susunan di layar; null berarti bawaan desain. */
  const daftar = computed<WidgetLayar[] | null>(() => {
    if (mengatur.value) return draf.value ?? beriKunci(susunanDatar(desain.value))
    return tersimpan.value && beriKunci(tersimpan.value)
  })
  const terlihat = computed(() => (daftar.value ?? []).filter((w) => modulnyaAktif(w.jenis)))
  const penuh = computed(() => (daftar.value?.length ?? 0) >= MAKS_WIDGET)

  async function muat(): Promise<void> {
    if (!mengatur.value) await isiBagian(api.susunan)
  }

  function tutup(): void {
    mengatur.value = false
    draf.value = null
    galat.value = ''
  }

  /** Dipanggil global/app.vue saat akun berganti. */
  function kosongkan(): void {
    sesi++
    buangBagian()
    tutup()
    menyimpan.value = false
  }

  function mulai(): void {
    if (!siap.value) return
    draf.value = tersimpan.value && beriKunci(tersimpan.value)
    galat.value = ''
    mengatur.value = true
  }

  async function selesai(): Promise<void> {
    if (menyimpan.value) return
    if (!berubah.value) return tutup()
    const ini = sesi
    menyimpan.value = true
    galat.value = ''
    const kirim = draf.value ? api.simpanSusunan(draf.value.map(bersih)) : api.hapusSusunan()
    await kirim.then(
      (isi) => {
        if (ini !== sesi) return
        bagian.value = { memuat: false, galat: '', isi }
        menyimpan.value = false
        tutup()
      },
      (sebab: unknown) => {
        if (ini !== sesi) return
        menyimpan.value = false
        galat.value = pesanGalat(sebab)
      },
    )
  }

  function ubah(aksi: (isi: WidgetLayar[]) => WidgetLayar[]): void {
    if (mengatur.value && !menyimpan.value) draf.value = aksi([...(daftar.value ?? [])])
  }

  /** `ke` dihitung di antara widget yang terlihat; yang tersembunyi tetap di tempatnya. */
  function pindah(kunci: string, ke: number): void {
    const dari = terlihat.value.findIndex((w) => w.kunci === kunci)
    if (dari < 0 || ke < 0 || ke >= terlihat.value.length || ke === dari) return
    const acuan = terlihat.value[ke]!.kunci
    ubah((isi) => {
      const [w] = isi.splice(
        isi.findIndex((x) => x.kunci === kunci),
        1,
      )
      const tempat = isi.findIndex((x) => x.kunci === acuan)
      isi.splice(ke > dari ? tempat + 1 : tempat, 0, w!)
      return isi
    })
  }

  const ukur = (kunci: string, lebar: LebarWidget) =>
    ubah((isi) => isi.map((w) => (w.kunci === kunci ? { ...w, lebar } : w)))

  const hapus = (kunci: string) => ubah((isi) => isi.filter((w) => w.kunci !== kunci))

  function tambah(w: Widget): void {
    if (penuh.value) return
    // Jenis bawaan tidak boleh ganda.
    if (w.jenis !== 'buatan' && daftar.value?.some((x) => x.jenis === w.jenis)) return
    const kunci = w.jenis === 'buatan' ? `baru-${++nomorBaru}` : w.jenis
    ubah((isi) => [...isi, { ...w, kunci }])
  }

  function kembalikan(): void {
    if (!menyimpan.value) draf.value = null
  }

  return {
    bagian,
    mengatur,
    draf,
    menyimpan,
    galat,
    siap,
    berubah,
    daftar,
    terlihat,
    penuh,
    muat,
    kosongkan,
    mulai,
    batal: tutup,
    selesai,
    pindah,
    ukur,
    hapus,
    tambah,
    kembalikan,
  }
})
