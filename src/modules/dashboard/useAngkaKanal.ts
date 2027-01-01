// Angka periode, grafik harian, dan tabel video satu kanal. Panggil buka() sesudah daftar kanal ada.
import { computed } from 'vue'
import { type MetaData, type Periode } from '../../global/api'
import { angka, jam, jamMenit, tanggalPeriode } from '../../global/format'
import { type Bagian } from '../../global/pemuat'
import { useAkunStore } from '../akun/stores/akun'
import { type AngkaWidget, type Ringkasan, type UrutVideo } from './api'
import { useDashboardStore } from './stores/dashboard'
import { useKanalTerpilih } from './useKanalTerpilih'

export const URUT: Record<UrutVideo, string> = {
  views: 'Penayangan',
  menit_ditonton: 'Waktu tonton',
  sub_masuk: 'Subscriber didapat',
  terbit_pada: 'Tanggal terbit',
}

// Durasi tidak bisa diurutkan di API.
export const KOLOM: [string, UrutVideo | null][] = [
  ['Terbit', 'terbit_pada'],
  ['Durasi', null],
  ['Penayangan', 'views'],
  ['Waktu tonton', 'menit_ditonton'],
  ['Subscriber didapat', 'sub_masuk'],
]

export const menitDanJam = (menit: number) => `${angka(menit)} menit (${jam(menit)})`

/** Semua tanggal periode dan angkanya; hari tanpa data bernilai null. */
export function deretHarian(isi: Ringkasan | undefined) {
  if (!isi?.sampai_tanggal) return null
  const tanggal = tanggalPeriode(isi.sampai_tanggal, isi.periode)
  const hari = new Map(isi.harian.map((h) => [h.tanggal, h]))
  const ambil = (kunci: AngkaWidget) => tanggal.map((t) => hari.get(t)?.[kunci] ?? null)
  return {
    tanggal,
    views: ambil('views'),
    menit_ditonton: ambil('menit_ditonton'),
    sub_masuk: ambil('sub_masuk'),
    sub_keluar: ambil('sub_keluar'),
  }
}

const hariIniPasifik = (iso: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date(iso))

export function useAngkaKanal() {
  const akun = useAkunStore()
  const data = useDashboardStore()
  const { dipilih } = useKanalTerpilih()

  const ringkasan = computed(() => data.ringkasan.isi)
  const video = computed(() => data.video.isi)

  const angkaPeriode = computed(() => {
    const agregat = ringkasan.value?.data.agregat
    return {
      penayangan: angka(agregat?.views),
      waktuTonton: jamMenit(agregat?.menit_ditonton),
      subDidapat: angka(agregat?.sub_masuk),
      subHilang: angka(agregat?.sub_keluar),
      subTotal: angka(ringkasan.value?.data.sub_total?.nilai),
    }
  })

  const grafik = computed(() => deretHarian(ringkasan.value?.data))

  /** Ringkasan satu rentang: dari periode yang sedang dipilih bila sama, selain itu dari simpanan. */
  function ringkasanRentang(rentang: Periode): Bagian<Ringkasan, MetaData> {
    const { memuat, galat, isi } = data.ringkasan
    const simpanan = data.rentang[rentang]
    if (rentang !== data.periode) return simpanan ?? { memuat: true, galat: '', isi: null }
    return { memuat, galat, isi: isi?.data.periode === rentang ? isi : (simpanan?.isi ?? null) }
  }
  const ulangRentang = (rentang: Periode) =>
    rentang === data.periode ? data.muatRingkasan() : data.muatRentang(rentang)

  /** Hari grafik mengikuti waktu Pasifik, sama dengan angka hariannya. */
  const hariTerbit = computed(() => {
    const hasil = new Map<string, string[]>()
    for (const v of data.terbaru.isi?.data.items ?? []) {
      if (v.terbit_pada === null) continue
      const t = hariIniPasifik(v.terbit_pada)
      hasil.set(t, [...(hasil.get(t) ?? []), v.judul ?? 'Video tanpa judul'])
    }
    return hasil
  })

  /** Urutannya sama dengan nomor di atas batang grafik. */
  const daftarTerbit = computed(() =>
    (grafik.value?.tanggal ?? []).flatMap((t) => {
      const judul = hariTerbit.value.get(t)
      return judul ? [{ tanggal: t, judul: judul.join(', ') }] : []
    }),
  )

  // Waktu terbit adalah waktu sungguhan, jadi mengikuti zona pengguna.
  const terbit = (iso: string | null) =>
    iso === null
      ? '-'
      : new Date(iso).toLocaleDateString('id-ID', {
          dateStyle: 'medium',
          timeZone: akun.pengguna?.zona_waktu ?? 'Asia/Jakarta',
        })

  function buka() {
    const id = dipilih.value?.id
    if (id !== undefined) void data.buka(id)
  }

  return {
    data,
    ringkasan,
    video,
    angkaPeriode,
    grafik,
    ringkasanRentang,
    ulangRentang,
    hariTerbit,
    daftarTerbit,
    terbit,
    buka,
  }
}
