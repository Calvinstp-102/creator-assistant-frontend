// Garis waktu episode. Semua tanggal berbentuk YYYY-MM-DD dan dihitung sebagai UTC.
import { api, type BulanKalender, type ItemBulan, type Sukses } from './api/klien'

/** Item tertunggak dari bulan mana pun, ditambahkan tanpa menggandakan yang sudah ada. */
export function gabung(items: ItemBulan[], tertunggak: ItemBulan[]): ItemBulan[] {
  const ada = new Set(items.map((i) => i.id))
  return [...items, ...tertunggak.filter((i) => !ada.has(i.id))]
}
import { NAMA_TAHAP } from './format'

const HARI_MS = 86_400_000
/** Lebar paling sempit sebuah strip, dalam hari, agar judulnya terbaca. */
export const LEBAR_MIN = 4
/** Jarak terjauh antara tahap dan tanggal terbit yang ikut diambil. */
const TEPI = 14

export const hariIniDi = (zona = 'Asia/Jakarta') =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(new Date())

export const tambahHari = (iso: string, hari: number) =>
  new Date(Date.parse(iso) + hari * HARI_MS).toISOString().slice(0, 10)

export const selisihHari = (dari: string, ke: string) =>
  Math.round((Date.parse(ke) - Date.parse(dari)) / HARI_MS)

export const tanggalPendek = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export function bulanDalam(dari: string, sampai: string): string[] {
  const hasil: string[] = []
  let [tahun, bulan] = dari.split('-').map(Number) as [number, number]
  for (;;) {
    const kunci = `${tahun}-${String(bulan).padStart(2, '0')}`
    if (kunci > sampai.slice(0, 7)) return hasil
    hasil.push(kunci)
    if (++bulan > 12) {
      bulan = 1
      tahun++
    }
  }
}

/** Gabungan semua bulan yang menyentuh rentang; satu saja gagal berarti gagal. */
export async function ambilRentang(awal: string, jumlah: number): Promise<Sukses<BulanKalender>> {
  const bulan = bulanDalam(tambahHari(awal, -TEPI), tambahHari(awal, jumlah - 1 + TEPI))
  const jawaban = await Promise.all(bulan.map((b) => api.kalenderBulan(b)))
  const pertama = jawaban[0]!
  return {
    data: {
      items: jawaban.flatMap((j) => j.data.items),
      momen: jawaban.flatMap((j) => j.data.momen),
      terpotong: jawaban.some((j) => j.data.terpotong),
      target: pertama.data.target,
    },
    meta: pertama.meta,
  }
}

export type KeadaanSel = 'biasa' | 'ok' | 'telat' | 'kini' | 'batal'

export interface SelTahap {
  kunci: string
  nama: string
  tanggal: string
  keadaan: KeadaanSel
}

export interface Strip {
  item: ItemBulan
  sel: SelTahap[]
  lewat: boolean
  usai: boolean
}

export function strip(item: ItemBulan, hariIni: string): Strip {
  const usai = item.status === 'terbit'
  const batal = item.status === 'batal'
  const keadaan = (tanggal: string, selesai: boolean): KeadaanSel => {
    if (selesai) return 'ok'
    if (batal) return 'batal'
    if (tanggal < hariIni) return 'telat'
    return tanggal === hariIni ? 'kini' : 'biasa'
  }
  const sel: SelTahap[] = item.tahap
    // Sesudah terbit, tahap sebelum terbit tidak lagi ditagih.
    .filter((t) => !usai || t.tahap === 'klip' || t.tahap === 'bagikan')
    .map((t) => ({
      kunci: t.tahap,
      nama: t.tahap === 'klip' ? 'Klip' : NAMA_TAHAP[t.tahap],
      tanggal: t.tenggat,
      keadaan: keadaan(t.tenggat, t.selesai_pada !== null),
    }))
  const terbit = item.terbit_pada ?? item.jadwal_pada
  if (terbit) {
    sel.push({
      kunci: 'terbit',
      nama: batal ? 'Batal' : item.status === 'ide' ? 'Ide' : 'Terbit',
      tanggal: terbit,
      keadaan: usai
        ? terbit === hariIni
          ? 'kini'
          : 'ok'
        : item.status === 'ide'
          ? 'biasa'
          : keadaan(terbit, false),
    })
  }
  sel.sort((a, b) => a.tanggal.localeCompare(b.tanggal))
  return { item, sel, usai, lewat: sel.some((s) => s.keadaan === 'telat') }
}

export interface Potong {
  /** Kolom awal di jendela, mulai 0. */
  mulai: number
  lebar: number
  /** Tahap yang jatuh di kolom yang sama ditumpuk; kosong adalah pengisi. */
  sel: SelTahap[][]
  /** Ukuran tiap isi `sel`, dalam hari. */
  ukuran: number[]
}

/** Bagian strip yang jatuh di jendela [awal, awal + jumlah). Yang lewat tenggat selalu ikut. */
export function potong(s: Strip, awal: string, jumlah: number): Potong | null {
  const kelompok: { kiri: number; kanan: number; sel: SelTahap[] }[] = []
  s.sel.forEach((satu, i) => {
    const dari = selisihHari(awal, satu.tanggal)
    const berikut = s.sel[i + 1]
    const sampai = dari + Math.max(1, berikut ? selisihHari(satu.tanggal, berikut.tanggal) : 1)
    if (dari >= jumlah || (sampai <= 0 && satu.keadaan !== 'telat')) return
    const kiri = Math.max(0, dari)
    const kanan = Math.max(kiri + 1, Math.min(jumlah, sampai))
    const terakhir = kelompok.at(-1)
    if (terakhir?.kiri === kiri) {
      terakhir.sel.push(satu)
      terakhir.kanan = kanan
    } else kelompok.push({ kiri, kanan, sel: [satu] })
  })
  const pertama = kelompok[0]
  if (!pertama) return null

  const sel = kelompok.map((k) => k.sel)
  const ukuran = kelompok.map((k, i) => (kelompok[i + 1]?.kiri ?? k.kanan) - k.kiri)
  let mulai = pertama.kiri
  let lebar = ukuran.reduce((a, b) => a + b, 0)
  // Pengisi di depan bila strip mepet ujung kanan, agar tiap tahap tetap di tanggalnya.
  const depan = Math.max(0, mulai - (jumlah - LEBAR_MIN))
  if (depan) {
    sel.unshift([])
    ukuran.unshift(depan)
    mulai -= depan
    lebar += depan
  }
  if (lebar < LEBAR_MIN) {
    sel.push([])
    ukuran.push(LEBAR_MIN - lebar)
    lebar = LEBAR_MIN
  }
  return { mulai, lebar, sel, ukuran }
}

/** Lajur untuk papan tegak: strip yang harinya bertumpuk tidak berbagi lajur. */
export function lajur(potongan: Pick<Potong, 'mulai' | 'lebar'>[]): number[] {
  const akhir: number[] = []
  return potongan.map(({ mulai, lebar }) => {
    let i = akhir.findIndex((a) => a <= mulai)
    if (i < 0) i = akhir.length
    akhir[i] = mulai + lebar
    return i
  })
}
