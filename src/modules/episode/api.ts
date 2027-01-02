// Endpoint, bentuk, dan pemeriksa jawaban modul ini. Bentuk mengikuti docs/openapi.yaml.
import {
  type Berhalaman,
  STATUS_IDE,
  type StatusIde,
  type NamaTahap,
  type RingkasTahap,
  type Kuota,
  BATAS_KIRIM_MS,
  type Penjaga,
  objek,
  teksAtauKosong,
  angkaAtauKosong,
  meta,
  metaData,
  berhalaman,
  namaTahap,
  kalenderItem,
  hitungan,
  panggil,
  mintaDengan,
  minta,
} from '../../global/api'

export type SaringanIde = 'aktif' | 'arsip'

export interface HalamanIde extends Berhalaman<Ide> {
  /** Seluruh ide milik pengguna, tidak ikut saringan. */
  jumlah: Record<SaringanIde, number>
}

export interface Ide {
  id: string
  judul: string
  catatan: string | null
  status: StatusIde
  disentuh_pada: string
}

export interface IsianIde {
  judul: string
  catatan: string | null
}

export interface Butir {
  teks: string
  selesai: boolean
}

export interface Tahap extends RingkasTahap {
  daftar_periksa: Butir[]
}

export interface UbahanTahap {
  tenggat?: string
  selesai?: boolean
  daftar_periksa?: Butir[]
}

export interface AngkaHari {
  /** Tanggal data (hari Pasifik), jangan dikonversi. */
  tanggal: string
  views: number | null
  menit_ditonton: number | null
  sub_masuk: number | null
}

export interface AngkaEpisode {
  video: { id: string; judul: string | null; thumbnail: string | null; tautan: string } | null
  hari1: AngkaHari | null
  hari7: AngkaHari | null
}

export const PLATFORM = ['instagram', 'tiktok', 'threads', 'x', 'whatsapp'] as const

export type Platform = (typeof PLATFORM)[number]

const BIDANG_BATAS = ['judul', 'deskripsi', ...PLATFORM] as const

/** Batas atas huruf per bidang. */
export type BatasHuruf = Record<(typeof BIDANG_BATAS)[number], number>

export type JenisDraf = 'kerangka' | 'paket'

export interface IsiKerangka {
  pembuka: string
  bagian: { judul: string; poin: string[] }[]
  penutup: string
  /** Pertanyaan tamu bila ada tamu, selain itu poin bahasan. */
  daftar: string[]
}

export interface IsiPaket {
  judul: string[]
  deskripsi: string
  catatan_episode: string
  caption: Record<Platform, string>
}

export interface BahanKerangka {
  ada_tamu: boolean
  topik: string
  tamu: string | null
}

export interface BahanPaket {
  catatan: string | null
  transkrip: string | null
}

export interface Draf<B, I> {
  bahan: B
  isi: I
  /** Angka di hasil yang tidak ada di bahan. */
  angka_dicek: string[]
  dibuat_pada: string
}

export type DrafKerangka = Draf<BahanKerangka, IsiKerangka>

export type DrafPaket = Draf<{ catatan: string | null; ada_transkrip: boolean }, IsiPaket>

export interface KeadaanDraf {
  kerangka: DrafKerangka | null
  paket: DrafPaket | null
  batas: BatasHuruf
  /** false bila model tidak dikonfigurasi atau kuota habis. */
  tersedia: boolean
  kuota: Pick<Kuota, 'harian' | 'bulanan'>
}

function ide(nilai: unknown): nilai is Ide {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    typeof nilai.judul === 'string' &&
    teksAtauKosong(nilai.catatan) &&
    (STATUS_IDE as readonly unknown[]).includes(nilai.status) &&
    typeof nilai.disentuh_pada === 'string'
  )
}

const halamanIde = (nilai: unknown): nilai is HalamanIde =>
  objek(nilai) &&
  objek(nilai.jumlah) &&
  typeof nilai.jumlah.aktif === 'number' &&
  typeof nilai.jumlah.arsip === 'number' &&
  berhalaman(nilai, ide)

function tahap(nilai: unknown): nilai is Tahap {
  return (
    objek(nilai) &&
    namaTahap(nilai.tahap) &&
    typeof nilai.tenggat === 'string' &&
    teksAtauKosong(nilai.selesai_pada) &&
    Array.isArray(nilai.daftar_periksa) &&
    nilai.daftar_periksa.every(
      (b: unknown) => objek(b) && typeof b.teks === 'string' && typeof b.selesai === 'boolean',
    )
  )
}

function daftarTahap(nilai: unknown): nilai is { items: Tahap[] } {
  return objek(nilai) && Array.isArray(nilai.items) && nilai.items.every(tahap)
}

function angkaHari(nilai: unknown): nilai is AngkaHari {
  return (
    objek(nilai) &&
    typeof nilai.tanggal === 'string' &&
    angkaAtauKosong(nilai.views) &&
    angkaAtauKosong(nilai.menit_ditonton) &&
    angkaAtauKosong(nilai.sub_masuk)
  )
}

function angkaEpisode(nilai: unknown): nilai is AngkaEpisode {
  if (!objek(nilai)) return false
  const { video: v, hari1, hari7 } = nilai
  return (
    (v === null ||
      (objek(v) &&
        typeof v.id === 'string' &&
        teksAtauKosong(v.judul) &&
        teksAtauKosong(v.thumbnail) &&
        typeof v.tautan === 'string')) &&
    (hari1 === null || angkaHari(hari1)) &&
    (hari7 === null || angkaHari(hari7))
  )
}

const daftarTeks = (nilai: unknown): nilai is string[] =>
  Array.isArray(nilai) && nilai.every((t: unknown) => typeof t === 'string')

function isiKerangka(nilai: unknown): nilai is IsiKerangka {
  return (
    objek(nilai) &&
    typeof nilai.pembuka === 'string' &&
    typeof nilai.penutup === 'string' &&
    daftarTeks(nilai.daftar) &&
    Array.isArray(nilai.bagian) &&
    nilai.bagian.every(
      (b: unknown) => objek(b) && typeof b.judul === 'string' && daftarTeks(b.poin),
    )
  )
}

function isiPaket(nilai: unknown): nilai is IsiPaket {
  if (!objek(nilai) || !objek(nilai.caption)) return false
  const { caption } = nilai
  return (
    daftarTeks(nilai.judul) &&
    typeof nilai.deskripsi === 'string' &&
    typeof nilai.catatan_episode === 'string' &&
    PLATFORM.every((p) => typeof caption[p] === 'string')
  )
}

function draf<B, I>(nilai: unknown, bahan: Penjaga<B>, isi: Penjaga<I>): nilai is Draf<B, I> {
  return (
    objek(nilai) &&
    bahan(nilai.bahan) &&
    isi(nilai.isi) &&
    daftarTeks(nilai.angka_dicek) &&
    typeof nilai.dibuat_pada === 'string'
  )
}

const bahanKerangka = (nilai: unknown): nilai is BahanKerangka =>
  objek(nilai) &&
  typeof nilai.ada_tamu === 'boolean' &&
  typeof nilai.topik === 'string' &&
  teksAtauKosong(nilai.tamu)

const bahanPaket = (nilai: unknown): nilai is DrafPaket['bahan'] =>
  objek(nilai) && teksAtauKosong(nilai.catatan) && typeof nilai.ada_transkrip === 'boolean'

function keadaanDraf(nilai: unknown): nilai is KeadaanDraf {
  if (!objek(nilai) || !objek(nilai.batas) || !objek(nilai.kuota)) return false
  const { batas, kuota: k } = nilai
  return (
    typeof nilai.tersedia === 'boolean' &&
    BIDANG_BATAS.every((b) => typeof batas[b] === 'number') &&
    hitungan(k.harian) &&
    hitungan(k.bulanan) &&
    (nilai.kerangka === null || draf(nilai.kerangka, bahanKerangka, isiKerangka)) &&
    (nilai.paket === null || draf(nilai.paket, bahanPaket, isiPaket))
  )
}

export const api = {
  ide: (status: SaringanIde, halaman: number) =>
    minta('GET', `/ide?status=${status}&halaman=${halaman}`, halamanIde),
  buatIde: (isi: IsianIde) => minta('POST', '/ide', ide, isi),
  ubahIde: (id: string, isi: Partial<IsianIde> & { status?: SaringanIde }) =>
    minta('PATCH', `/ide/${id}`, ide, isi),
  hapusIde: async (id: string) => void (await panggil('DELETE', `/ide/${id}`)),
  jadikanEpisode: (id: string, jadwal_pada: string | null) =>
    minta('POST', `/ide/${id}/jadikan-episode`, kalenderItem, { jadwal_pada }),
  tahap: (id: string) => minta('GET', `/kalender/${id}/tahap`, daftarTahap),
  siapkanTahap: (id: string) => minta('POST', `/kalender/${id}/tahap`, daftarTahap),
  ubahTahap: (id: string, nama: NamaTahap, isi: UbahanTahap) =>
    minta('PATCH', `/kalender/${id}/tahap/${nama}`, tahap, isi),
  angkaEpisode: (id: string) => mintaDengan('GET', `/kalender/${id}/angka`, angkaEpisode, metaData),
  draf: (id: string) => minta('GET', `/kalender/${id}/draf`, keadaanDraf),
  buatDraf: (id: string, jenis: JenisDraf, bahan: BahanKerangka | BahanPaket) =>
    mintaDengan('POST', `/kalender/${id}/draf/${jenis}`, keadaanDraf, meta, bahan, BATAS_KIRIM_MS),
  simpanDraf: (id: string, jenis: JenisDraf, isi: IsiKerangka | IsiPaket) =>
    minta('PUT', `/kalender/${id}/draf/${jenis}`, keadaanDraf, { isi }),
}
