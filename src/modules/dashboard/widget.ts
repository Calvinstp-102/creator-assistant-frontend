// Nama, ukuran, dan aturan tiap widget halaman Data. Tidak memanggil API.
import { modulAktif, type NamaModul } from '../../global/app'
import type {
  AngkaWidget,
  BentukWidget,
  JenisBawaan,
  LebarWidget,
  Widget,
  WidgetBuatan,
} from './api'

/** Batas server. */
export const MAKS_WIDGET = 24
export const MAKS_JUDUL = 60

export const NAMA_LEBAR: Record<LebarWidget, string> = {
  3: 'Kecil',
  4: 'Sedang',
  6: 'Setengah',
  8: 'Lebar',
  9: 'Lebih lebar',
  12: 'Penuh',
}

export const NAMA_ANGKA: Record<AngkaWidget, string> = {
  views: 'Penayangan',
  menit_ditonton: 'Waktu tonton',
  sub_masuk: 'Subscriber didapat',
  sub_keluar: 'Subscriber hilang',
}

export const NAMA_BENTUK: Record<BentukWidget, string> = {
  angka: 'Angka besar',
  batang: 'Batang per hari',
  tabel: 'Tabel per hari',
}

interface Keterangan {
  nama: string
  isi: string
  /** Ukuran yang muat; yang pertama dipakai saat widget ditambahkan. */
  lebar: readonly LebarWidget[]
  modul?: NamaModul
}

const ANGKA_MUAT = [3, 4, 6] as const
const GRAFIK_MUAT = [6, 4, 8, 9, 12] as const

export const BAWAAN: Record<JenisBawaan, Keterangan> = {
  pv: { nama: 'Penayangan', isi: 'Angka besar', lebar: ANGKA_MUAT },
  wt: { nama: 'Waktu tonton', isi: 'Angka besar', lebar: ANGKA_MUAT },
  sd: { nama: 'Subscriber didapat', isi: 'Angka besar', lebar: ANGKA_MUAT },
  ts: { nama: 'Total subscriber', isi: 'Angka besar', lebar: ANGKA_MUAT },
  cpv: { nama: 'Penayangan per hari', isi: 'Batang per hari', lebar: [12, 6, 8, 9] },
  cwt: { nama: 'Waktu tonton per hari', isi: 'Batang per hari', lebar: GRAFIK_MUAT },
  subhari: { nama: 'Subscriber per hari', isi: 'Batang per hari', lebar: GRAFIK_MUAT },
  video: { nama: 'Video', isi: 'Daftar video', lebar: [12, 6, 8, 9] },
  hari: {
    nama: 'Hari ini',
    isi: 'Tugas dan daftar periksa',
    lebar: [4, 6, 8, 9, 12],
    modul: 'rencana',
  },
  target: { nama: 'Target terbit', isi: 'Angka besar', lebar: [4, 3, 6], modul: 'rencana' },
  tanya: {
    nama: 'Tanya soal kanalmu',
    isi: 'Kotak tanya',
    lebar: [4, 3, 6, 8, 9, 12],
    modul: 'tanya',
  },
  pita: { nama: 'Pita kerja', isi: 'Jadwal 15 hari', lebar: [12], modul: 'rencana' },
}

export const LEBAR_BENTUK: Record<BentukWidget, readonly LebarWidget[]> = {
  angka: ANGKA_MUAT,
  batang: GRAFIK_MUAT,
  tabel: GRAFIK_MUAT,
}

export const namaWidget = (w: Widget) => (w.jenis === 'buatan' ? w.judul : BAWAAN[w.jenis].nama)

const urut = (daftar: Iterable<LebarWidget>) => [...new Set(daftar)].sort((a, b) => a - b)

export const pilihanLebar = (bentuk: BentukWidget) => urut(LEBAR_BENTUK[bentuk])

/** Ukuran yang tersimpan selalu ikut, walau tidak lagi ditawarkan. */
export const pilihanUkuran = (w: Widget) =>
  urut([...(w.jenis === 'buatan' ? LEBAR_BENTUK[w.bentuk] : BAWAAN[w.jenis].lebar), w.lebar])

/** Widget modul yang mati disembunyikan, tetapi tetap ada di susunan yang disimpan. */
export function modulnyaAktif(jenis: Widget['jenis']): boolean {
  const modul = jenis === 'buatan' ? undefined : BAWAAN[jenis].modul
  return !modul || modulAktif(modul)
}

/** Kartu angka tetap dua sejajar di layar sempit. */
export const berupaAngka = (w: Widget) =>
  w.jenis === 'buatan' ? w.bentuk === 'angka' : ['pv', 'wt', 'sd', 'ts'].includes(w.jenis)

/** Hanya kunci yang dikenal server; kunci lain membuat seluruh susunan ditolak. */
export function bersih(w: Widget): Widget {
  if (w.jenis !== 'buatan') return { jenis: w.jenis, lebar: w.lebar }
  const { jenis, lebar, judul, angka, bentuk, rentang }: WidgetBuatan = w
  return { jenis, lebar, judul, angka, bentuk, rentang }
}

/** Satu baris tanpa karakter kontrol, sesuai syarat server. */
export const rapikanJudul = (judul: string) => judul.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').trim()
