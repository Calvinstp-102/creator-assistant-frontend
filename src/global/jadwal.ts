// Garis waktu episode. Semua tanggal berbentuk YYYY-MM-DD dan dihitung sebagai UTC.
import type { ItemBulan, KalenderItem } from './api'
import { modulAktif } from './app'
import { NAMA_STATUS, NAMA_TAHAP, tanggalData } from './format'

/** Item tertunggak dari bulan mana pun, ditambahkan tanpa menggandakan yang sudah ada. */
export function gabung(items: ItemBulan[], tertunggak: ItemBulan[]): ItemBulan[] {
  const ada = new Set(items.map((i) => i.id))
  return [...items, ...tertunggak.filter((i) => !ada.has(i.id))]
}

const HARI_MS = 86_400_000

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
  // Tanpa modul Episode, tahap tidak bisa dibuka atau dicentang, jadi tidak ditagih.
  const sel: SelTahap[] = (modulAktif('episode') ? item.tahap : [])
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

export interface Tanda {
  nada: 'lime' | 'coral' | 'soft'
  ikon: string
  teks: string
}

/** Label keadaan episode: yang paling mendesak dulu. */
export function tandaEpisode(item: ItemBulan, hariIni: string): Tanda {
  if (item.status === 'terbit') return { nada: 'lime', ikon: '✓', teks: 'Terbit' }
  if (item.status === 'batal') return { nada: 'soft', ikon: '✕', teks: 'Batal' }
  const tahap = strip(item, hariIni).sel.filter((s) => s.kunci !== 'terbit')
  const nama = (kunci: string) => NAMA_TAHAP[kunci as keyof typeof NAMA_TAHAP]
  const telat = tahap.find((s) => s.keadaan === 'telat')
  if (telat) {
    const lewat = selisihHari(telat.tanggal, hariIni)
    return { nada: 'coral', ikon: '▲', teks: `${nama(telat.kunci)} telat ${lewat} hari` }
  }
  const kini = tahap.find((s) => s.keadaan === 'kini')
  if (kini) return { nada: 'lime', ikon: '●', teks: `${nama(kini.kunci)} jatuh tempo hari ini` }
  return { nada: 'soft', ikon: '○', teks: NAMA_STATUS[item.status] }
}

export function keteranganJadwal(item: KalenderItem): string {
  if (item.terbit_pada) return `Terbit ${tanggalData(item.terbit_pada)}`
  if (!item.jadwal_pada) return 'Belum ada tanggal'
  const awalan = item.status === 'batal' ? 'Dulu dijadwalkan' : 'Dijadwalkan'
  return `${awalan} ${tanggalData(item.jadwal_pada)}`
}

/** Senin dari minggu yang memuat tanggal itu. */
export const seninDari = (iso: string) => tambahHari(iso, -((new Date(iso).getUTCDay() + 6) % 7))

/** Bulan kalender mengikuti hari Minggu dari minggu yang tampil. */
export const bulanMinggu = (senin: string) => tambahHari(senin, 6).slice(0, 7)

export const akhirBulan = (bulan: string) => {
  const [tahun, nomor] = bulan.split('-').map(Number) as [number, number]
  return new Date(Date.UTC(tahun, nomor, 0)).toISOString().slice(0, 10)
}

/** Rentang yang diambil: minggu yang tampil dan seluruh bulan kalendernya. */
export function rentangPapan(senin: string): { awal: string; jumlah: number } {
  const bulan = bulanMinggu(senin)
  const satu = `${bulan}-01`
  const awal = senin < satu ? senin : satu
  return { awal, jumlah: selisihHari(awal, akhirBulan(bulan)) + 1 }
}

export interface Acara {
  item: ItemBulan
  sel: SelTahap
}

/** Semua tahap dan jadwal terbit, dikelompokkan per tanggal. */
export function agenda(items: ItemBulan[], hariIni: string): Map<string, Acara[]> {
  const hasil = new Map<string, Acara[]>()
  for (const item of items) {
    for (const sel of strip(item, hariIni).sel) {
      hasil.set(sel.tanggal, [...(hasil.get(sel.tanggal) ?? []), { item, sel }])
    }
  }
  return hasil
}
