// Bentuk mengikuti docs/openapi.yaml.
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

export const PERIODE = [7, 28, 90] as const
export type Periode = (typeof PERIODE)[number]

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
  id: number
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

export interface Kesehatan {
  status: 'sehat'
}

export interface Pengguna {
  id: number
  nama: string
  email: string
  zona_waktu: string
}

export interface Kanal {
  id: number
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

export interface HasilCabut {
  dicabut_di_google: boolean
}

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

type Metode = 'GET' | 'POST' | 'DELETE'
type Penjaga<T> = (nilai: unknown) => nilai is T

function objek(nilai: unknown): nilai is Record<string, unknown> {
  return typeof nilai === 'object' && nilai !== null
}

const teksAtauKosong = (nilai: unknown) => nilai === null || typeof nilai === 'string'
const sebabAtauKosong = (nilai: unknown) =>
  nilai === null || (SEBAB_REKAM as readonly unknown[]).includes(nilai)

const angkaAtauKosong = (nilai: unknown) => nilai === null || typeof nilai === 'number'
const kecukupan = (nilai: unknown) => ['cukup', 'tipis', 'kosong'].includes(nilai as string)

function meta(nilai: unknown): nilai is Meta {
  return objek(nilai) && typeof nilai.data_sampai === 'string' && kecukupan(nilai.kecukupan)
}

function metaData(nilai: unknown): nilai is MetaData {
  return objek(nilai) && teksAtauKosong(nilai.data_sampai) && kecukupan(nilai.kecukupan)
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
    typeof nilai.id === 'number' &&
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

function kesehatan(nilai: unknown): nilai is Kesehatan {
  return objek(nilai) && nilai.status === 'sehat'
}

function pengguna(nilai: unknown): nilai is Pengguna {
  return (
    objek(nilai) &&
    typeof nilai.id === 'number' &&
    typeof nilai.nama === 'string' &&
    typeof nilai.email === 'string' &&
    typeof nilai.zona_waktu === 'string'
  )
}

function kanal(nilai: unknown): nilai is Kanal {
  return (
    objek(nilai) &&
    typeof nilai.id === 'number' &&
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

function hasilCabut(nilai: unknown): nilai is HasilCabut {
  return objek(nilai) && typeof nilai.dicabut_di_google === 'boolean'
}

let belumMasuk = () => {}

/** Dipanggil tiap server menjawab 401, misalnya saat sesi habis. */
export function padaBelumMasuk(aksi: () => void): void {
  belumMasuk = aksi
}

const tokenCsrf = () => /(?:^|;\s*)XSRF-TOKEN=([^;]*)/.exec(document.cookie)?.[1]

async function panggil(
  metode: Metode,
  alamat: string,
  isi?: object,
  bolehUlang = true,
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
  }).catch(() => {
    throw new GalatApi('jaringan', 'Server tidak dapat dihubungi.', 0)
  })

  // 419 berarti belum diproses, jadi aman diulang sekali dengan token baru.
  if (respons.status === 419 && bolehUlang) {
    await panggil('GET', '/csrf')
    return panggil(metode, alamat, isi, false)
  }

  if (!respons.ok) {
    if (respons.status === 401) belumMasuk()

    // Proxy atau server mati bisa membalas bukan JSON.
    const galat: unknown = await respons.json().catch(() => null)
    if (objek(galat) && typeof galat.kode === 'string' && typeof galat.pesan === 'string') {
      throw new GalatApi(galat.kode, galat.pesan, respons.status)
    }
    throw new GalatApi('galat_server', 'Server sedang bermasalah.', respons.status)
  }

  return respons
}

async function mintaDengan<T, M>(
  metode: Metode,
  alamat: string,
  penjaga: Penjaga<T>,
  penjagaMeta: Penjaga<M>,
  isi?: object,
): Promise<Sukses<T, M>> {
  const respons = await panggil(metode, alamat, isi)
  const jawaban: unknown = await respons.json().catch(() => null)

  if (objek(jawaban) && penjaga(jawaban.data) && penjagaMeta(jawaban.meta)) {
    return { data: jawaban.data, meta: jawaban.meta }
  }
  throw new GalatApi('respons_tidak_dikenal', 'Jawaban server tidak dikenali.', respons.status)
}

const minta = <T>(metode: Metode, alamat: string, penjaga: Penjaga<T>, isi?: object) =>
  mintaDengan(metode, alamat, penjaga, meta, isi)

export const api = {
  kesehatan: () => minta('GET', '/kesehatan', kesehatan),
  terimaUndangan: (isi: { token: string; nama: string; sandi: string }) =>
    minta('POST', '/undangan/terima', pengguna, isi),
  masuk: (isi: { email: string; sandi: string }) => minta('POST', '/login', pengguna, isi),
  keluar: async () => void (await panggil('POST', '/logout')),
  saya: () => minta('GET', '/saya', pengguna),
  hapusAkun: (sandi: string) => minta('DELETE', '/akun', hasilCabut, { sandi }),
  kanal: () => minta('GET', '/kanal', daftarKanal),
  putusKanal: (id: number) => minta('DELETE', `/kanal/${id}`, hasilCabut),
  ringkasan: (id: number, periode: Periode) =>
    mintaDengan('GET', `/kanal/${id}/ringkasan?periode=${periode}`, ringkasan, metaData),
  video: (id: number, periode: Periode, urut: UrutVideo, halaman: number) =>
    mintaDengan(
      'GET',
      `/kanal/${id}/video?periode=${periode}&urut=${urut}&halaman=${halaman}`,
      halamanVideo,
      metaData,
    ),
}
