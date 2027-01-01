import { onMounted } from 'vue'
import { angka, jamMenit, waktuZona } from '../../global/format'
import { useAkunStore } from '../akun/stores/akun'
import { useKanalStore } from '../kanal/stores/kanal'
import { type Laporan } from './api'
import { useLaporanStore } from './stores/laporan'

// Dua minggu hanya disandingkan: tanpa selisih, persentase, atau panah.
const baris = (l: Laporan) =>
  (
    [
      ['Penayangan', 'views', angka],
      ['Waktu tonton', 'menit_ditonton', jamMenit],
      ['Subscriber didapat', 'sub_masuk', angka],
      ['Subscriber hilang', 'sub_keluar', angka],
    ] as const
  ).map(([nama, kunci, format]) => [
    nama,
    format(l.minggu_ini[kunci]),
    format(l.minggu_lalu?.[kunci]),
  ])

export function useLaporan() {
  const data = useLaporanStore()
  const kanal = useKanalStore()
  const akun = useAkunStore()

  const namaKanal = (id: string) =>
    kanal.keadaan.jenis === 'berhasil'
      ? kanal.keadaan.daftar.find((k) => k.id === id)?.judul
      : undefined

  const tanggalTerbit = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu, false)

  onMounted(data.buka)

  return { data, baris, namaKanal, tanggalTerbit }
}
