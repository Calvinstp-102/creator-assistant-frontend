// Endpoint, bentuk, dan pemeriksa jawaban modul ini. Bentuk mengikuti docs/openapi.yaml.
import {
  PERIODE,
  type Periode,
  objek,
  teksAtauKosong,
  angkaAtauKosong,
  metaData,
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
  harian: { tanggal: string; views: number | null; menit_ditonton: number | null }[]
}

export interface Video {
  id: string
  judul: string | null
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
        angkaAtauKosong(h.menit_ditonton),
    )
  )
}

function video(nilai: unknown): nilai is Video {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    teksAtauKosong(nilai.judul) &&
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

export const api = {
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
