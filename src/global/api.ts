// Pemanggil API dan bentuk yang dipakai lebih dari satu modul. Bentuk mengikuti docs/openapi.yaml.
// Endpoint tiap modul ada di modules/<modul>/api.ts.
export interface Meta {
  data_sampai: string
  kecukupan: 'cukup' | 'tipis' | 'kosong'
}

/** Meta endpoint data: data_sampai tanggal saja (hari Pasifik), jangan dikonversi. */
export interface MetaData {
  data_sampai: string | null
  kecukupan: Meta['kecukupan']
}

export interface Sukses<T, M = Meta> {
  data: T
  meta: M
}

/** Bentuk uuid dari server (huruf kecil), untuk id yang datang dari alamat halaman. */
export const POLA_UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

export const PERIODE = [7, 28, 90] as const
export type Periode = (typeof PERIODE)[number]

export interface Kesehatan {
  status: 'sehat'
}

export interface HasilCabut {
  dicabut_di_google: boolean
}

export interface Berhalaman<T> {
  items: T[]
  halaman: number
  total_halaman: number
  total: number
}

const PERIODE_TARGET = ['minggu', 'bulan'] as const
export type PeriodeTarget = (typeof PERIODE_TARGET)[number]

export const STATUS_KALENDER = ['ide', 'dijadwalkan', 'terbit', 'batal'] as const
export type StatusKalender = (typeof STATUS_KALENDER)[number]

export interface KalenderItem {
  id: string
  judul: string
  jadwal_pada: string | null
  status: StatusKalender
  terbit_pada: string | null
  video_id: string | null
}

export const STATUS_IDE = ['aktif', 'dipakai', 'arsip'] as const
export type StatusIde = (typeof STATUS_IDE)[number]

export const NAMA_TAHAP_API = ['riset', 'rekam', 'edit', 'unggah', 'klip', 'bagikan'] as const
export type NamaTahap = (typeof NAMA_TAHAP_API)[number]

export interface RingkasTahap {
  tahap: NamaTahap
  tenggat: string
  selesai_pada: string | null
}

export type ItemBulan = KalenderItem & { tahap: RingkasTahap[] }

export interface Kuota {
  harian: { terpakai: number; batas: number }
  bulanan: { terpakai: number; batas: number }
  tersedia: boolean
}

/** Jawaban model (chat, usul rencana, draf) bisa puluhan detik. */
export const BATAS_KIRIM_MS = 240_000

export class GalatApi extends Error {
  constructor(
    readonly kode: string,
    pesan: string,
    readonly status: number,
  ) {
    super(pesan)
    this.name = 'GalatApi'
  }
}

export const pesanGalat = (galat: unknown): string =>
  galat instanceof GalatApi ? galat.message : 'Terjadi kesalahan.'

type Metode = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type Penjaga<T> = (nilai: unknown) => nilai is T

export function objek(nilai: unknown): nilai is Record<string, unknown> {
  return typeof nilai === 'object' && nilai !== null
}

export const teksAtauKosong = (nilai: unknown) => nilai === null || typeof nilai === 'string'
export const angkaAtauKosong = (nilai: unknown) => nilai === null || typeof nilai === 'number'
const kecukupan = (nilai: unknown) => ['cukup', 'tipis', 'kosong'].includes(nilai as string)

export function meta(nilai: unknown): nilai is Meta {
  return objek(nilai) && typeof nilai.data_sampai === 'string' && kecukupan(nilai.kecukupan)
}

export function metaData(nilai: unknown): nilai is MetaData {
  return objek(nilai) && teksAtauKosong(nilai.data_sampai) && kecukupan(nilai.kecukupan)
}

export function hasilCabut(nilai: unknown): nilai is HasilCabut {
  return objek(nilai) && typeof nilai.dicabut_di_google === 'boolean'
}

export function berhalaman<T>(nilai: unknown, item: Penjaga<T>): nilai is Berhalaman<T> {
  return (
    objek(nilai) &&
    Array.isArray(nilai.items) &&
    nilai.items.every(item) &&
    typeof nilai.halaman === 'number' &&
    typeof nilai.total_halaman === 'number' &&
    typeof nilai.total === 'number'
  )
}

export const periodeTarget = (nilai: unknown) =>
  (PERIODE_TARGET as readonly unknown[]).includes(nilai)

export const namaTahap = (nilai: unknown) => (NAMA_TAHAP_API as readonly unknown[]).includes(nilai)

export function kalenderItem(nilai: unknown): nilai is KalenderItem {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    typeof nilai.judul === 'string' &&
    teksAtauKosong(nilai.jadwal_pada) &&
    (STATUS_KALENDER as readonly unknown[]).includes(nilai.status) &&
    teksAtauKosong(nilai.terbit_pada) &&
    teksAtauKosong(nilai.video_id)
  )
}

export function hitungan(nilai: unknown): nilai is Kuota['harian'] {
  return objek(nilai) && typeof nilai.terpakai === 'number' && typeof nilai.batas === 'number'
}

export function kuota(nilai: unknown): nilai is Kuota {
  return (
    objek(nilai) &&
    hitungan(nilai.harian) &&
    hitungan(nilai.bulanan) &&
    typeof nilai.tersedia === 'boolean'
  )
}

let belumMasuk = () => {}

/** Dipanggil tiap server menjawab 401, misalnya saat sesi habis. */
export function padaBelumMasuk(aksi: () => void): void {
  belumMasuk = aksi
}

let perluSetuju = () => {}

/** Dipanggil tiap server menjawab 403 perlu_setuju. */
export function padaPerluSetuju(aksi: () => void): void {
  perluSetuju = aksi
}

const tokenCsrf = () => /(?:^|;\s*)XSRF-TOKEN=([^;]*)/.exec(document.cookie)?.[1]

export async function panggil(
  metode: Metode,
  alamat: string,
  isi?: object,
  bolehUlang = true,
  batasMs?: number,
): Promise<Response> {
  const ubah = metode !== 'GET'
  if (ubah && !tokenCsrf()) await panggil('GET', '/csrf')

  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = tokenCsrf()
  if (ubah && token) headers['X-XSRF-TOKEN'] = decodeURIComponent(token)
  if (isi) headers['Content-Type'] = 'application/json'

  const respons = await fetch(`/api${alamat}`, {
    method: metode,
    headers,
    body: isi ? JSON.stringify(isi) : undefined,
    signal: batasMs ? AbortSignal.timeout(batasMs) : undefined,
  }).catch((e: unknown) => {
    if (e instanceof DOMException && e.name === 'TimeoutError') {
      throw new GalatApi('batas_waktu', 'Server terlalu lama menjawab.', 0)
    }
    throw new GalatApi('jaringan', 'Server tidak dapat dihubungi.', 0)
  })

  // 419 berarti belum diproses, jadi aman diulang sekali dengan token baru.
  if (respons.status === 419 && bolehUlang) {
    await panggil('GET', '/csrf')
    return panggil(metode, alamat, isi, false, batasMs)
  }

  if (!respons.ok) {
    if (respons.status === 401) belumMasuk()

    // Proxy atau server mati bisa membalas bukan JSON.
    const galat: unknown = await respons.json().catch(() => null)
    if (objek(galat) && typeof galat.kode === 'string' && typeof galat.pesan === 'string') {
      if (respons.status === 403 && galat.kode === 'perlu_setuju') perluSetuju()
      throw new GalatApi(galat.kode, galat.pesan, respons.status)
    }
    throw new GalatApi('galat_server', 'Server sedang bermasalah.', respons.status)
  }

  return respons
}

export async function mintaDengan<T, M>(
  metode: Metode,
  alamat: string,
  penjaga: Penjaga<T>,
  penjagaMeta: Penjaga<M>,
  isi?: object,
  batasMs?: number,
): Promise<Sukses<T, M>> {
  const respons = await panggil(metode, alamat, isi, true, batasMs)
  const jawaban: unknown = await respons.json().catch(() => null)

  if (objek(jawaban) && penjaga(jawaban.data) && penjagaMeta(jawaban.meta)) {
    return { data: jawaban.data, meta: jawaban.meta }
  }
  throw new GalatApi('respons_tidak_dikenal', 'Jawaban server tidak dikenali.', respons.status)
}

export const minta = <T>(metode: Metode, alamat: string, penjaga: Penjaga<T>, isi?: object) =>
  mintaDengan(metode, alamat, penjaga, meta, isi)

function kesehatan(nilai: unknown): nilai is Kesehatan {
  return objek(nilai) && nilai.status === 'sehat'
}

export const api = {
  kesehatan: () => minta('GET', '/kesehatan', kesehatan),
}
