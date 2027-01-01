import { type NamaTahap, type StatusIde, type StatusKalender } from './api'

export const NAMA_STATUS: Record<StatusKalender, string> = {
  ide: 'Ide',
  dijadwalkan: 'Dijadwalkan',
  terbit: 'Terbit',
  batal: 'Batal',
}

export const NAMA_STATUS_IDE: Record<StatusIde, string> = {
  aktif: 'Aktif',
  dipakai: 'Sudah jadi episode',
  arsip: 'Arsip',
}

export const NAMA_TAHAP: Record<NamaTahap, string> = {
  riset: 'Riset',
  rekam: 'Rekam',
  edit: 'Edit',
  unggah: 'Unggah',
  klip: 'Potong klip',
  bagikan: 'Bagikan',
}

// Angka dari sumber hanya diformat; tidak ada yang dihitung selain ganti satuan.
const bulat = new Intl.NumberFormat('id-ID')
const satuDesimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })
const ringkas = new Intl.NumberFormat('id-ID', { notation: 'compact' })

/** null berarti tidak ada data, bukan 0. */
export const angka = (nilai: number | null | undefined) =>
  nilai == null ? '-' : bulat.format(nilai)

export const angkaSumbu = (nilai: number) =>
  nilai < 10_000 ? bulat.format(nilai) : ringkas.format(nilai)

export const jam = (menit: number) => `${satuDesimal.format(menit / 60)} jam`

export const waktuTonton = (menit: number | null | undefined) =>
  menit == null ? '-' : `${bulat.format(menit)} menit (${jam(menit)})`

// Tanggal data (YYYY-MM-DD) dibaca dan ditulis sebagai UTC agar tidak bergeser.
export const tanggalData = (iso: string, bulan: 'long' | 'short' = 'long') =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: bulan,
    year: 'numeric',
    timeZone: 'UTC',
  })

/** "Sabtu, 2 Januari 2027"; dateStyle 'full' menulis "02 Januari". */
export const tanggalLengkap = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

/** "4 sampai 10 Januari 2027"; bulan dan tahun awal hanya ditulis bila berbeda. */
export function rentangTanggal(dari: string, sampai: string): string {
  if (dari.slice(0, 7) === sampai.slice(0, 7)) {
    return `${Number(dari.slice(8))} sampai ${tanggalData(sampai)}`
  }
  const awal =
    dari.slice(0, 4) === sampai.slice(0, 4)
      ? new Date(dari).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          timeZone: 'UTC',
        })
      : tanggalData(dari)
  return `${awal} sampai ${tanggalData(sampai)}`
}

/** Waktu sungguhan (bukan tanggal data), ditampilkan di zona pengguna. */
export const waktuZona = (iso: string, zona = 'Asia/Jakarta', denganJam = true) =>
  new Date(iso).toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: denganJam ? 'short' : undefined,
    timeZone: zona,
  })

/** Ringkas: "96 j 12 m". */
export const jamMenit = (menit: number | null | undefined) =>
  menit == null ? '-' : `${angka(Math.floor(menit / 60))} j ${menit % 60} m`

export function durasi(detik: number | null): string {
  if (detik === null) return '-'
  const dua = (n: number) => String(n).padStart(2, '0')
  const j = Math.floor(detik / 3600)
  const m = Math.floor((detik % 3600) / 60)
  const d = dua(detik % 60)
  return j ? `${j}:${dua(m)}:${d}` : `${m}:${d}`
}

/** Semua tanggal dalam periode yang berakhir di `sampai`, untuk sumbu grafik. */
export function tanggalPeriode(sampai: string, periode: number): string[] {
  const akhir = Date.parse(`${sampai}T00:00:00Z`)
  return Array.from({ length: periode }, (_, i) =>
    new Date(akhir - (periode - 1 - i) * 86_400_000).toISOString().slice(0, 10),
  )
}
