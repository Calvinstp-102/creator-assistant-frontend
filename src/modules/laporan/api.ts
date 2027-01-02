// Endpoint, bentuk, dan pemeriksa jawaban modul ini. Bentuk mengikuti docs/openapi.yaml.
import {
  type Berhalaman,
  type PeriodeTarget,
  type NamaTahap,
  objek,
  teksAtauKosong,
  angkaAtauKosong,
  metaData,
  berhalaman,
  periodeTarget,
  namaTahap,
  panggil,
  mintaDengan,
  minta,
} from '../../global/api'

export interface AngkaMinggu {
  views: number | null
  menit_ditonton: number | null
  sub_masuk: number | null
  sub_keluar: number | null
}

export interface Laporan {
  id: string
  kanal_id: string
  /** Tanggal data (hari Pasifik), jangan dikonversi. */
  minggu: string
  sampai: string
  minggu_ini: AngkaMinggu
  minggu_lalu: AngkaMinggu | null
  video_terbit: {
    id: string
    judul: string | null
    thumbnail: string | null
    tautan: string
    terbit_pada: string | null
  }[]
  narasi: string | null
  narasi_dari_ai: boolean
  terkirim_pada: string | null
}

export type Notifikasi = {
  id: string
  dibaca_pada: string | null
  dibuat_pada: string
} & (
  | { jenis: 'laporan_siap'; data: { laporan_id: string | null; minggu: string } }
  | { jenis: 'lama_tidak_upload'; data: { hari: number; terakhir_terbit: string } }
  | { jenis: 'kanal_terputus'; data: { dihapus_pada: string } }
  | {
      jenis: 'jadwal_dekat'
      data: {
        kalender_item_id: string | null
        judul: string
        jadwal_pada: string
        sisa_hari: number
      }
    }
  | {
      jenis: 'tahap_tenggat'
      data: { kalender_item_id: string | null; judul: string; tahap: NamaTahap; tenggat: string }
    }
  | { jenis: 'ide_lama'; data: { ide_id: string | null; judul: string; hari: number } }
  | {
      jenis: 'momen_dekat'
      data: { nama: string; tanggal: string; hari_lagi: number; perkiraan: boolean }
    }
  | {
      jenis: 'target_belum'
      data: { periode: PeriodeTarget; target: number; terbit: number; sampai: string }
    }
  | { jenis: 'tonggak_subscriber'; data: { jumlah: number } }
)

export type HalamanNotifikasi = Berhalaman<Notifikasi> & { belum_dibaca: number }

function angkaMinggu(nilai: unknown): nilai is AngkaMinggu {
  return (
    objek(nilai) &&
    angkaAtauKosong(nilai.views) &&
    angkaAtauKosong(nilai.menit_ditonton) &&
    angkaAtauKosong(nilai.sub_masuk) &&
    angkaAtauKosong(nilai.sub_keluar)
  )
}

function laporan(nilai: unknown): nilai is Laporan {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    typeof nilai.kanal_id === 'string' &&
    typeof nilai.minggu === 'string' &&
    typeof nilai.sampai === 'string' &&
    angkaMinggu(nilai.minggu_ini) &&
    (nilai.minggu_lalu === null || angkaMinggu(nilai.minggu_lalu)) &&
    Array.isArray(nilai.video_terbit) &&
    nilai.video_terbit.every(
      (v: unknown) =>
        objek(v) &&
        typeof v.id === 'string' &&
        teksAtauKosong(v.judul) &&
        teksAtauKosong(v.thumbnail) &&
        typeof v.tautan === 'string' &&
        teksAtauKosong(v.terbit_pada),
    ) &&
    teksAtauKosong(nilai.narasi) &&
    typeof nilai.narasi_dari_ai === 'boolean' &&
    teksAtauKosong(nilai.terkirim_pada)
  )
}

const halamanLaporan = (nilai: unknown): nilai is Berhalaman<Laporan> => berhalaman(nilai, laporan)

function notifikasi(nilai: unknown): nilai is Notifikasi {
  if (!objek(nilai) || !objek(nilai.data)) return false
  const { jenis, data } = nilai
  return (
    typeof nilai.id === 'string' &&
    teksAtauKosong(nilai.dibaca_pada) &&
    typeof nilai.dibuat_pada === 'string' &&
    ((jenis === 'laporan_siap' &&
      teksAtauKosong(data.laporan_id) &&
      typeof data.minggu === 'string') ||
      (jenis === 'lama_tidak_upload' &&
        typeof data.hari === 'number' &&
        typeof data.terakhir_terbit === 'string') ||
      (jenis === 'kanal_terputus' && typeof data.dihapus_pada === 'string') ||
      (jenis === 'jadwal_dekat' &&
        teksAtauKosong(data.kalender_item_id) &&
        typeof data.judul === 'string' &&
        typeof data.jadwal_pada === 'string' &&
        typeof data.sisa_hari === 'number') ||
      (jenis === 'tahap_tenggat' &&
        teksAtauKosong(data.kalender_item_id) &&
        typeof data.judul === 'string' &&
        namaTahap(data.tahap) &&
        typeof data.tenggat === 'string') ||
      (jenis === 'ide_lama' &&
        teksAtauKosong(data.ide_id) &&
        typeof data.judul === 'string' &&
        typeof data.hari === 'number') ||
      (jenis === 'momen_dekat' &&
        typeof data.nama === 'string' &&
        typeof data.tanggal === 'string' &&
        typeof data.hari_lagi === 'number' &&
        typeof data.perkiraan === 'boolean') ||
      (jenis === 'target_belum' &&
        periodeTarget(data.periode) &&
        typeof data.target === 'number' &&
        typeof data.terbit === 'number' &&
        typeof data.sampai === 'string') ||
      (jenis === 'tonggak_subscriber' && typeof data.jumlah === 'number'))
  )
}

function halamanNotifikasi(nilai: unknown): nilai is HalamanNotifikasi {
  return objek(nilai) && typeof nilai.belum_dibaca === 'number' && berhalaman(nilai, notifikasi)
}

export const api = {
  laporan: (halaman: number) =>
    mintaDengan('GET', `/laporan?halaman=${halaman}`, halamanLaporan, metaData),
  notifikasi: (halaman: number) =>
    minta('GET', `/notifikasi?halaman=${halaman}`, halamanNotifikasi),
  bacaNotifikasi: async (id: string) => void (await panggil('POST', `/notifikasi/${id}/baca`)),
}
