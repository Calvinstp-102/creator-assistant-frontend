// Endpoint, bentuk, dan pemeriksa jawaban modul ini. Bentuk mengikuti docs/openapi.yaml.
import {
  type Sukses,
  type Berhalaman,
  type PeriodeTarget,
  type KalenderItem,
  type ItemBulan,
  BATAS_KIRIM_MS,
  objek,
  teksAtauKosong,
  meta,
  berhalaman,
  periodeTarget,
  namaTahap,
  kalenderItem,
  panggil,
  mintaDengan,
  minta,
} from '../../global/api'
import { bulanDalam, tambahHari } from '../../global/jadwal'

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

export type IsianKalender = Omit<KalenderItem, 'id' | 'video_id'>

export type UbahanKalender = Partial<IsianKalender & Pick<KalenderItem, 'video_id'>>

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

export const api = {
  tertunggak: () => minta('GET', '/kalender/tertunggak', tunggakan),
  kalender: (halaman: number) => minta('GET', `/kalender?halaman=${halaman}`, halamanKalender),
  kalenderBulan: (bulan: string) => minta('GET', `/kalender/bulan?bulan=${bulan}`, bulanKalender),
  satuKalender: (id: string) => minta('GET', `/kalender/${id}`, kalenderItem),
  buatKalender: (isi: IsianKalender) => minta('POST', '/kalender', kalenderItem, isi),
  ubahKalender: (id: string, isi: UbahanKalender) =>
    minta('PATCH', `/kalender/${id}`, kalenderItem, isi),
  hapusKalender: async (id: string) => void (await panggil('DELETE', `/kalender/${id}`)),
  rencana: () => minta('GET', '/rencana', keadaanRencana),
  buatRencana: () =>
    mintaDengan('POST', '/rencana', keadaanRencana, meta, undefined, BATAS_KIRIM_MS),
  setujuiRencana: (id: string, usulan: IsianUsulan[]) =>
    minta('POST', `/rencana/${id}/setujui`, daftarKalender, { usulan }),
}

/** Jarak terjauh antara tahap dan tanggal terbit yang ikut diambil. */
const TEPI = 14

/** Gabungan semua bulan yang menyentuh rentang; satu saja gagal berarti gagal. */
export async function ambilRentang(awal: string, jumlah: number): Promise<Sukses<BulanKalender>> {
  const bulan = bulanDalam(tambahHari(awal, -TEPI), tambahHari(awal, jumlah - 1 + TEPI))
  const jawaban = await Promise.all(bulan.map((b) => api.kalenderBulan(b)))
  const pertama = jawaban[0]!
  return {
    data: {
      items: jawaban.flatMap((j) => j.data.items),
      momen: jawaban.flatMap((j) => j.data.momen),
      terpotong: jawaban.some((j) => j.data.terpotong),
      target: pertama.data.target,
    },
    meta: pertama.meta,
  }
}
