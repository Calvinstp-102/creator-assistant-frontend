// Endpoint, bentuk, dan pemeriksa jawaban modul ini. Bentuk mengikuti docs/openapi.yaml.
import {
  type Berhalaman,
  type Kuota,
  BATAS_KIRIM_MS,
  objek,
  teksAtauKosong,
  meta,
  berhalaman,
  kuota,
  panggil,
  mintaDengan,
  minta,
} from '../../global/api'

export interface Percakapan {
  id: string
  judul: string | null
  diperbarui_pada: string
}

export interface TabelMentah {
  judul: string
  kolom: string[]
  baris: (string | number | null)[][]
}

export interface Pesan {
  id: string
  peran: 'pengguna' | 'asisten'
  isi: string
  /** true berarti isi adalah pesan baku. */
  ditolak: boolean
  data_mentah: TabelMentah[] | null
  dibuat_pada: string
}

export interface HasilKirim {
  pertanyaan: Pesan
  jawaban: Pesan
  kuota: Kuota
}

function percakapan(nilai: unknown): nilai is Percakapan {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    teksAtauKosong(nilai.judul) &&
    typeof nilai.diperbarui_pada === 'string'
  )
}

const halamanPercakapan = (nilai: unknown): nilai is Berhalaman<Percakapan> =>
  berhalaman(nilai, percakapan)

function tabelMentah(nilai: unknown): nilai is TabelMentah {
  return (
    objek(nilai) &&
    typeof nilai.judul === 'string' &&
    Array.isArray(nilai.kolom) &&
    nilai.kolom.every((k: unknown) => typeof k === 'string') &&
    Array.isArray(nilai.baris) &&
    nilai.baris.every(
      (b: unknown) =>
        Array.isArray(b) &&
        b.every((s: unknown) => s === null || typeof s === 'string' || typeof s === 'number'),
    )
  )
}

function pesan(nilai: unknown): nilai is Pesan {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    (nilai.peran === 'pengguna' || nilai.peran === 'asisten') &&
    typeof nilai.isi === 'string' &&
    typeof nilai.ditolak === 'boolean' &&
    (nilai.data_mentah === null ||
      (Array.isArray(nilai.data_mentah) && nilai.data_mentah.every(tabelMentah))) &&
    typeof nilai.dibuat_pada === 'string'
  )
}

function daftarPesan(nilai: unknown): nilai is { items: Pesan[] } {
  return objek(nilai) && Array.isArray(nilai.items) && nilai.items.every(pesan)
}

function hasilKirim(nilai: unknown): nilai is HasilKirim {
  return objek(nilai) && pesan(nilai.pertanyaan) && pesan(nilai.jawaban) && kuota(nilai.kuota)
}

export const api = {
  percakapan: (halaman: number) =>
    minta('GET', `/percakapan?halaman=${halaman}`, halamanPercakapan),
  buatPercakapan: () => minta('POST', '/percakapan', percakapan),
  hapusPercakapan: async (id: string) => void (await panggil('DELETE', `/percakapan/${id}`)),
  pesan: (id: string) => minta('GET', `/percakapan/${id}/pesan`, daftarPesan),
  kirimPesan: (id: string, isi: string) =>
    mintaDengan('POST', `/percakapan/${id}/pesan`, hasilKirim, meta, { isi }, BATAS_KIRIM_MS),
  kuota: () => minta('GET', '/kuota', kuota),
}
