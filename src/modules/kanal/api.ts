// Endpoint, bentuk, dan pemeriksa jawaban modul ini. Bentuk mengikuti docs/openapi.yaml.
import { objek, teksAtauKosong, hasilCabut, minta } from '../../global/api'

export interface Kanal {
  id: string
  judul: string | null
  status: 'aktif' | 'terputus'
  status_sebab: 'token_mati' | null
  terputus_pada: string | null
  dihapus_pada: string | null
  /** Tanggal saja (hari Pasifik), jangan dikonversi ke zona lain. */
  data_sampai: string | null
  direkam_pada: string | null
  rekam_gagal: SebabRekam | null
  /** Terisi bila data kanal tersimpan tetapi angka per video gagal. */
  video_gagal: SebabRekam | null
}

const SEBAB_REKAM = ['gagal_google', 'kuota_google', 'ditolak_google', 'galat_lain'] as const

export type SebabRekam = (typeof SEBAB_REKAM)[number]

const sebabAtauKosong = (nilai: unknown) =>
  nilai === null || (SEBAB_REKAM as readonly unknown[]).includes(nilai)

function kanal(nilai: unknown): nilai is Kanal {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    teksAtauKosong(nilai.judul) &&
    (nilai.status === 'aktif' || nilai.status === 'terputus') &&
    (nilai.status_sebab === null || nilai.status_sebab === 'token_mati') &&
    teksAtauKosong(nilai.terputus_pada) &&
    teksAtauKosong(nilai.dihapus_pada) &&
    teksAtauKosong(nilai.data_sampai) &&
    teksAtauKosong(nilai.direkam_pada) &&
    sebabAtauKosong(nilai.rekam_gagal) &&
    sebabAtauKosong(nilai.video_gagal)
  )
}

function daftarKanal(nilai: unknown): nilai is Kanal[] {
  return Array.isArray(nilai) && nilai.every(kanal)
}

export const api = {
  kanal: () => minta('GET', '/kanal', daftarKanal),
  putusKanal: (id: string) => minta('DELETE', `/kanal/${id}`, hasilCabut),
}
