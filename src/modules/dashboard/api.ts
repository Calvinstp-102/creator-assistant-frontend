// Endpoint, bentuk, dan pemeriksa jawaban modul ini. Bentuk mengikuti docs/openapi.yaml.
import {
  PERIODE,
  type Periode,
  objek,
  teksAtauKosong,
  angkaAtauKosong,
  metaData,
  minta,
  mintaDengan,
} from '../../global/api'

export type UrutVideo = 'views' | 'menit_ditonton' | 'sub_masuk' | 'terbit_pada'

export interface Ringkasan {
  periode: Periode
  sampai_tanggal: string | null
  agregat: {
    views: number | null
    menit_ditonton: number | null
    sub_masuk: number | null
    sub_keluar: number | null
  } | null
  sub_total: { nilai: number; tanggal: string } | null
  harian: ({ tanggal: string } & Record<AngkaWidget, number | null>)[]
}

// Widget Beranda. Kunci di luar bentuk ini ditolak server saat menyimpan.
export const JENIS_BAWAAN = [
  'pv',
  'wt',
  'sd',
  'ts',
  'cpv',
  'cwt',
  'subhari',
  'video',
  'hari',
  'target',
  'tanya',
  'pita',
] as const
export type JenisBawaan = (typeof JENIS_BAWAAN)[number]

/** Lebar dalam grid 12 kolom. */
export const LEBAR_WIDGET = [3, 4, 6, 8, 9, 12] as const
export type LebarWidget = (typeof LEBAR_WIDGET)[number]

export const ANGKA_WIDGET = ['views', 'menit_ditonton', 'sub_masuk', 'sub_keluar'] as const
export type AngkaWidget = (typeof ANGKA_WIDGET)[number]

export const BENTUK_WIDGET = ['angka', 'batang', 'tabel'] as const
export type BentukWidget = (typeof BENTUK_WIDGET)[number]

export interface WidgetBawaan {
  jenis: JenisBawaan
  lebar: LebarWidget
}
export interface WidgetBuatan {
  jenis: 'buatan'
  lebar: LebarWidget
  judul: string
  angka: AngkaWidget
  bentuk: BentukWidget
  rentang: Periode
}
export type Widget = WidgetBawaan | WidgetBuatan

/** null: belum diatur, pakai bawaan desain. []: semua widget dihapus. */
export interface SusunanWidget {
  isi: Widget[] | null
}

export interface Video {
  id: string
  judul: string | null
  thumbnail: string | null
  tautan: string
  terbit_pada: string | null
  durasi: number | null
  views: number | null
  menit_ditonton: number | null
  sub_masuk: number | null
}

export interface HalamanVideo {
  items: Video[]
  halaman: number
  total_halaman: number
  total: number
}

function ringkasan(nilai: unknown): nilai is Ringkasan {
  if (!objek(nilai)) return false
  const { agregat, sub_total: total, harian } = nilai
  return (
    (PERIODE as readonly unknown[]).includes(nilai.periode) &&
    teksAtauKosong(nilai.sampai_tanggal) &&
    (agregat === null ||
      (objek(agregat) &&
        angkaAtauKosong(agregat.views) &&
        angkaAtauKosong(agregat.menit_ditonton) &&
        angkaAtauKosong(agregat.sub_masuk) &&
        angkaAtauKosong(agregat.sub_keluar))) &&
    (total === null ||
      (objek(total) && typeof total.nilai === 'number' && typeof total.tanggal === 'string')) &&
    Array.isArray(harian) &&
    harian.every(
      (h: unknown) =>
        objek(h) &&
        typeof h.tanggal === 'string' &&
        angkaAtauKosong(h.views) &&
        angkaAtauKosong(h.menit_ditonton) &&
        angkaAtauKosong(h.sub_masuk) &&
        angkaAtauKosong(h.sub_keluar),
    )
  )
}

function video(nilai: unknown): nilai is Video {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    teksAtauKosong(nilai.judul) &&
    teksAtauKosong(nilai.thumbnail) &&
    typeof nilai.tautan === 'string' &&
    teksAtauKosong(nilai.terbit_pada) &&
    angkaAtauKosong(nilai.durasi) &&
    angkaAtauKosong(nilai.views) &&
    angkaAtauKosong(nilai.menit_ditonton) &&
    angkaAtauKosong(nilai.sub_masuk)
  )
}

function halamanVideo(nilai: unknown): nilai is HalamanVideo {
  return (
    objek(nilai) &&
    Array.isArray(nilai.items) &&
    nilai.items.every(video) &&
    typeof nilai.halaman === 'number' &&
    typeof nilai.total_halaman === 'number' &&
    typeof nilai.total === 'number'
  )
}

const salahSatu = (daftar: readonly unknown[], nilai: unknown) => daftar.includes(nilai)

function widget(nilai: unknown): nilai is Widget {
  if (!objek(nilai) || !salahSatu(LEBAR_WIDGET, nilai.lebar)) return false
  if (nilai.jenis !== 'buatan') return salahSatu(JENIS_BAWAAN, nilai.jenis)
  return (
    typeof nilai.judul === 'string' &&
    salahSatu(ANGKA_WIDGET, nilai.angka) &&
    salahSatu(BENTUK_WIDGET, nilai.bentuk) &&
    salahSatu(PERIODE, nilai.rentang)
  )
}

function susunanWidget(nilai: unknown): nilai is SusunanWidget {
  return (
    objek(nilai) && (nilai.isi === null || (Array.isArray(nilai.isi) && nilai.isi.every(widget)))
  )
}

export const api = {
  susunan: () => minta('GET', '/susunan-widget', susunanWidget),
  simpanSusunan: (isi: Widget[]) => minta('PUT', '/susunan-widget', susunanWidget, { isi }),
  hapusSusunan: () => minta('DELETE', '/susunan-widget', susunanWidget),
  ringkasan: (id: string, periode: Periode) =>
    mintaDengan('GET', `/kanal/${id}/ringkasan?periode=${periode}`, ringkasan, metaData),
  video: (id: string, periode: Periode, urut: UrutVideo, halaman: number) =>
    mintaDengan(
      'GET',
      `/kanal/${id}/video?periode=${periode}&urut=${urut}&halaman=${halaman}`,
      halamanVideo,
      metaData,
    ),
}
