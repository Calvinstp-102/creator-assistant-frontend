// Angka periode, grafik harian, dan tabel video satu kanal. Panggil buka() sesudah daftar kanal ada.
import { computed, ref } from 'vue'
import { angka, jam, jamMenit, tanggalPeriode } from '../../global/format'
import { useAkunStore } from '../akun/stores/akun'
import { type UrutVideo } from './api'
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

export const SERI = { views: 'Penayangan', menit: 'Waktu tonton' } as const

export const menitDanJam = (menit: number) => `${angka(menit)} menit (${jam(menit)})`

const hariIniPasifik = (iso: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date(iso))

export function useAngkaKanal() {
  const akun = useAkunStore()
  const data = useDashboardStore()
  const { dibuka, dipilih } = useKanalTerpilih()

  const ringkasan = computed(() => data.ringkasan.isi)
  const video = computed(() => data.video.isi)

  const angkaPeriode = computed(() => {
    const agregat = ringkasan.value?.data.agregat
    return [
      ['Penayangan', angka(agregat?.views)],
      ['Waktu tonton', jamMenit(agregat?.menit_ditonton)],
      ['Subscriber didapat', angka(agregat?.sub_masuk)],
      ['Subscriber hilang', angka(agregat?.sub_keluar)],
    ]
  })

  const grafik = computed(() => {
    const isi = ringkasan.value?.data
    if (!isi?.sampai_tanggal) return null
    const tanggal = tanggalPeriode(isi.sampai_tanggal, isi.periode)
    const hari = new Map(isi.harian.map((h) => [h.tanggal, h]))
    return {
      tanggal,
      views: tanggal.map((t) => hari.get(t)?.views ?? null),
      menit: tanggal.map((t) => hari.get(t)?.menit_ditonton ?? null),
    }
  })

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

  const seri = ref<keyof typeof SERI>('views')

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
    dibuka,
    ringkasan,
    video,
    angkaPeriode,
    grafik,
    hariTerbit,
    daftarTerbit,
    seri,
    terbit,
    buka,
  }
}
