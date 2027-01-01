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

/** Bentuk uuid dari server (huruf kecil), untuk id yang datang dari alamat halaman. */
export const POLA_UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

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

export interface Kesehatan {
  status: 'sehat'
}

export interface Pengguna {
  id: string
  nama: string
  email: string
  zona_waktu: string
  /** true bila versi kebijakan dan ketentuan yang berlaku belum disetujui. */
  perlu_setuju: boolean
  versi_ketentuan: number
}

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

export interface HasilCabut {
  dicabut_di_google: boolean
}

export interface Berhalaman<T> {
  items: T[]
  halaman: number
  total_halaman: number
  total: number
}

export type SaringanIde = 'aktif' | 'arsip'

export interface HalamanIde extends Berhalaman<Ide> {
  /** Seluruh ide milik pengguna, tidak ikut saringan. */
  jumlah: Record<SaringanIde, number>
}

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
  video_terbit: { id: string; judul: string | null; terbit_pada: string | null }[]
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

export interface Pengaturan {
  hari_tanpa_upload: number
  email_laporan: boolean
  email_pengingat: boolean
  email_kanal_terputus: boolean
  /** null berarti target mati. */
  target_jumlah: number | null
  target_periode: PeriodeTarget
  ingatkan_momen: boolean
}

const PERIODE_TARGET = ['minggu', 'bulan'] as const
export type PeriodeTarget = (typeof PERIODE_TARGET)[number]

export interface Momen {
  nama: string
  tanggal: string
  /** true berarti tanggalnya belum dipastikan. */
  perkiraan: boolean
}

/** Periode yang sedang berjalan, bukan bulan yang sedang dilihat. */
export interface Target {
  periode: PeriodeTarget
  jumlah: number
  terbit: number
  mulai: string
  sampai: string
}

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

export type IsianKalender = Omit<KalenderItem, 'id' | 'video_id'>
export type UbahanKalender = Partial<IsianKalender & Pick<KalenderItem, 'video_id'>>

export const STATUS_IDE = ['aktif', 'dipakai', 'arsip'] as const
export type StatusIde = (typeof STATUS_IDE)[number]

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

export const NAMA_TAHAP_API = ['riset', 'rekam', 'edit', 'unggah', 'klip', 'bagikan'] as const
export type NamaTahap = (typeof NAMA_TAHAP_API)[number]

export interface Butir {
  teks: string
  selesai: boolean
}

export interface Tahap {
  tahap: NamaTahap
  tenggat: string
  selesai_pada: string | null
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
  video: { id: string; judul: string | null } | null
  hari1: AngkaHari | null
  hari7: AngkaHari | null
}

export type RingkasTahap = Pick<Tahap, 'tahap' | 'tenggat' | 'selesai_pada'>
export type ItemBulan = KalenderItem & { tahap: RingkasTahap[] }

export interface BulanKalender {
  items: ItemBulan[]
  /** true bila item bulan itu lebih dari batas server. */
  terpotong: boolean
  momen: Momen[]
  target: Target | null
}

export interface Tunggakan {
  items: ItemBulan[]
  /** true bila lebih dari 50 item tertunggak. */
  terpotong: boolean
}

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

export interface Kuota {
  harian: { terpakai: number; batas: number }
  bulanan: { terpakai: number; batas: number }
  tersedia: boolean
}

export interface HasilKirim {
  pertanyaan: Pesan
  jawaban: Pesan
  kuota: Kuota
}

export interface Usulan {
  tanggal: string
  judul: string
  ide_id: string | null
  asal: 'ide' | 'baru'
  alasan: string | null
}

export interface KeadaanRencana {
  /** Senin minggu rencana. */
  minggu: string
  sisa_buat: number
  /** false bila model tidak dikonfigurasi. */
  tersedia: boolean
  rencana: { id: string; status: 'usul' | 'disetujui'; usulan: Usulan[] } | null
}

export type IsianUsulan = Pick<Usulan, 'tanggal' | 'judul' | 'ide_id'>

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

/** Jawaban model (chat, usul rencana, draf) bisa puluhan detik. */
const BATAS_KIRIM_MS = 240_000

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

function kesehatan(nilai: unknown): nilai is Kesehatan {
  return objek(nilai) && nilai.status === 'sehat'
}

function pengguna(nilai: unknown): nilai is Pengguna {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    typeof nilai.nama === 'string' &&
    typeof nilai.email === 'string' &&
    typeof nilai.zona_waktu === 'string' &&
    typeof nilai.perlu_setuju === 'boolean' &&
    typeof nilai.versi_ketentuan === 'number'
  )
}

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

function hasilCabut(nilai: unknown): nilai is HasilCabut {
  return objek(nilai) && typeof nilai.dicabut_di_google === 'boolean'
}

function berhalaman<T>(nilai: unknown, item: Penjaga<T>): nilai is Berhalaman<T> {
  return (
    objek(nilai) &&
    Array.isArray(nilai.items) &&
    nilai.items.every(item) &&
    typeof nilai.halaman === 'number' &&
    typeof nilai.total_halaman === 'number' &&
    typeof nilai.total === 'number'
  )
}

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

const periodeTarget = (nilai: unknown) => (PERIODE_TARGET as readonly unknown[]).includes(nilai)

function halamanNotifikasi(nilai: unknown): nilai is HalamanNotifikasi {
  return objek(nilai) && typeof nilai.belum_dibaca === 'number' && berhalaman(nilai, notifikasi)
}

function pengaturan(nilai: unknown): nilai is Pengaturan {
  return (
    objek(nilai) &&
    typeof nilai.hari_tanpa_upload === 'number' &&
    typeof nilai.email_laporan === 'boolean' &&
    typeof nilai.email_pengingat === 'boolean' &&
    typeof nilai.email_kanal_terputus === 'boolean' &&
    angkaAtauKosong(nilai.target_jumlah) &&
    periodeTarget(nilai.target_periode) &&
    typeof nilai.ingatkan_momen === 'boolean'
  )
}

function kalenderItem(nilai: unknown): nilai is KalenderItem {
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

const namaTahap = (nilai: unknown) => (NAMA_TAHAP_API as readonly unknown[]).includes(nilai)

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
    (v === null || (objek(v) && typeof v.id === 'string' && teksAtauKosong(v.judul))) &&
    (hari1 === null || angkaHari(hari1)) &&
    (hari7 === null || angkaHari(hari7))
  )
}

const halamanKalender = (nilai: unknown): nilai is Berhalaman<KalenderItem> =>
  berhalaman(nilai, kalenderItem)

function itemBulan(nilai: unknown): nilai is ItemBulan {
  return (
    objek(nilai) &&
    kalenderItem(nilai) &&
    Array.isArray(nilai.tahap) &&
    nilai.tahap.every(
      (t: unknown) =>
        objek(t) &&
        namaTahap(t.tahap) &&
        typeof t.tenggat === 'string' &&
        teksAtauKosong(t.selesai_pada),
    )
  )
}

function bulanKalender(nilai: unknown): nilai is BulanKalender {
  return (
    objek(nilai) &&
    Array.isArray(nilai.items) &&
    nilai.items.every(itemBulan) &&
    typeof nilai.terpotong === 'boolean' &&
    Array.isArray(nilai.momen) &&
    nilai.momen.every(momen) &&
    (nilai.target === null || target(nilai.target))
  )
}

function tunggakan(nilai: unknown): nilai is Tunggakan {
  return (
    objek(nilai) &&
    Array.isArray(nilai.items) &&
    nilai.items.every(itemBulan) &&
    typeof nilai.terpotong === 'boolean'
  )
}

function momen(nilai: unknown): nilai is Momen {
  return (
    objek(nilai) &&
    typeof nilai.nama === 'string' &&
    typeof nilai.tanggal === 'string' &&
    typeof nilai.perkiraan === 'boolean'
  )
}

function target(nilai: unknown): nilai is Target {
  return (
    objek(nilai) &&
    periodeTarget(nilai.periode) &&
    typeof nilai.jumlah === 'number' &&
    typeof nilai.terbit === 'number' &&
    typeof nilai.mulai === 'string' &&
    typeof nilai.sampai === 'string'
  )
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

function hitungan(nilai: unknown): nilai is Kuota['harian'] {
  return objek(nilai) && typeof nilai.terpakai === 'number' && typeof nilai.batas === 'number'
}

function kuota(nilai: unknown): nilai is Kuota {
  return (
    objek(nilai) &&
    hitungan(nilai.harian) &&
    hitungan(nilai.bulanan) &&
    typeof nilai.tersedia === 'boolean'
  )
}

function hasilKirim(nilai: unknown): nilai is HasilKirim {
  return objek(nilai) && pesan(nilai.pertanyaan) && pesan(nilai.jawaban) && kuota(nilai.kuota)
}

function usulan(nilai: unknown): nilai is Usulan {
  return (
    objek(nilai) &&
    typeof nilai.tanggal === 'string' &&
    typeof nilai.judul === 'string' &&
    teksAtauKosong(nilai.ide_id) &&
    (nilai.asal === 'ide' || nilai.asal === 'baru') &&
    teksAtauKosong(nilai.alasan)
  )
}

function keadaanRencana(nilai: unknown): nilai is KeadaanRencana {
  if (!objek(nilai)) return false
  const { rencana: r } = nilai
  return (
    typeof nilai.minggu === 'string' &&
    typeof nilai.sisa_buat === 'number' &&
    typeof nilai.tersedia === 'boolean' &&
    (r === null ||
      (objek(r) &&
        typeof r.id === 'string' &&
        (r.status === 'usul' || r.status === 'disetujui') &&
        Array.isArray(r.usulan) &&
        r.usulan.every(usulan)))
  )
}

function daftarKalender(nilai: unknown): nilai is { items: KalenderItem[] } {
  return objek(nilai) && Array.isArray(nilai.items) && nilai.items.every(kalenderItem)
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

async function panggil(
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

async function mintaDengan<T, M>(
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

const minta = <T>(metode: Metode, alamat: string, penjaga: Penjaga<T>, isi?: object) =>
  mintaDengan(metode, alamat, penjaga, meta, isi)

export const api = {
  kesehatan: () => minta('GET', '/kesehatan', kesehatan),
  terimaUndangan: (isi: { token: string; nama: string; sandi: string; setuju: true }) =>
    minta('POST', '/undangan/terima', pengguna, isi),
  setujui: (versi: number) => minta('POST', '/persetujuan', pengguna, { versi }),
  masuk: (isi: { email: string; sandi: string }) => minta('POST', '/login', pengguna, isi),
  keluar: async () => void (await panggil('POST', '/logout')),
  saya: () => minta('GET', '/saya', pengguna),
  hapusAkun: (sandi: string) => minta('DELETE', '/akun', hasilCabut, { sandi }),
  gantiSandi: async (sandi_lama: string, sandi_baru: string) =>
    void (await panggil('PUT', '/sandi', { sandi_lama, sandi_baru })),
  tertunggak: () => minta('GET', '/kalender/tertunggak', tunggakan),
  kanal: () => minta('GET', '/kanal', daftarKanal),
  putusKanal: (id: string) => minta('DELETE', `/kanal/${id}`, hasilCabut),
  ringkasan: (id: string, periode: Periode) =>
    mintaDengan('GET', `/kanal/${id}/ringkasan?periode=${periode}`, ringkasan, metaData),
  video: (id: string, periode: Periode, urut: UrutVideo, halaman: number) =>
    mintaDengan(
      'GET',
      `/kanal/${id}/video?periode=${periode}&urut=${urut}&halaman=${halaman}`,
      halamanVideo,
      metaData,
    ),
  laporan: (halaman: number) =>
    mintaDengan('GET', `/laporan?halaman=${halaman}`, halamanLaporan, metaData),
  notifikasi: (halaman: number) =>
    minta('GET', `/notifikasi?halaman=${halaman}`, halamanNotifikasi),
  bacaNotifikasi: async (id: string) => void (await panggil('POST', `/notifikasi/${id}/baca`)),
  pengaturan: () => minta('GET', '/pengaturan', pengaturan),
  simpanPengaturan: (isi: Pengaturan) => minta('PUT', '/pengaturan', pengaturan, isi),
  kalender: (halaman: number) => minta('GET', `/kalender?halaman=${halaman}`, halamanKalender),
  kalenderBulan: (bulan: string) => minta('GET', `/kalender/bulan?bulan=${bulan}`, bulanKalender),
  satuKalender: (id: string) => minta('GET', `/kalender/${id}`, kalenderItem),
  buatKalender: (isi: IsianKalender) => minta('POST', '/kalender', kalenderItem, isi),
  ubahKalender: (id: string, isi: UbahanKalender) =>
    minta('PATCH', `/kalender/${id}`, kalenderItem, isi),
  hapusKalender: async (id: string) => void (await panggil('DELETE', `/kalender/${id}`)),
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
  percakapan: (halaman: number) =>
    minta('GET', `/percakapan?halaman=${halaman}`, halamanPercakapan),
  buatPercakapan: () => minta('POST', '/percakapan', percakapan),
  hapusPercakapan: async (id: string) => void (await panggil('DELETE', `/percakapan/${id}`)),
  pesan: (id: string) => minta('GET', `/percakapan/${id}/pesan`, daftarPesan),
  kirimPesan: (id: string, isi: string) =>
    mintaDengan('POST', `/percakapan/${id}/pesan`, hasilKirim, meta, { isi }, BATAS_KIRIM_MS),
  kuota: () => minta('GET', '/kuota', kuota),
  rencana: () => minta('GET', '/rencana', keadaanRencana),
  buatRencana: () =>
    mintaDengan('POST', '/rencana', keadaanRencana, meta, undefined, BATAS_KIRIM_MS),
  setujuiRencana: (id: string, usulan: IsianUsulan[]) =>
    minta('POST', `/rencana/${id}/setujui`, daftarKalender, { usulan }),
}
