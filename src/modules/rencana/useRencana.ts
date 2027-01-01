// Tampilan wajib memasang ref="judulHalaman" untuk perpindahan fokus.
import { computed, onMounted, useTemplateRef } from 'vue'
import { hariIniDi, tambahHari } from '../../global/jadwal'
import { useAkunStore } from '../akun/stores/akun'
import { useRencanaStore } from './stores/rencana'

export function useRencana() {
  const toko = useRencanaStore()
  const akun = useAkunStore()
  const judulHalaman = useTemplateRef<HTMLElement>('judulHalaman')

  const data = computed(() => toko.keadaan.isi?.data)
  const rencana = computed(() => data.value?.rencana)
  const disetujui = computed(() => rencana.value?.status === 'disetujui')
  const akhir = computed(() => (data.value ? tambahHari(data.value.minggu, 6) : ''))

  /** Tanggal paling awal yang boleh dipilih: Senin minggu itu, atau hari ini bila sudah lewat. */
  const palingAwal = computed(() => {
    const hariIni = hariIniDi(akun.pengguna?.zona_waktu)
    const senin = data.value?.minggu ?? ''
    return hariIni > senin ? hariIni : senin
  })

  const tanggalSah = (tanggal: string) => tanggal >= palingAwal.value && tanggal <= akhir.value
  const bisaSetuju = computed(
    () => toko.draf.length > 0 && toko.draf.every((b) => b.judul.trim() && tanggalSah(b.tanggal)),
  )

  const namaHari = (iso: string) =>
    iso ? new Date(iso).toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'UTC' }) : '-'
  const angkaHari = (iso: string) => (iso ? Number(iso.slice(8)) : '')
  const namaAsal = (asal: 'ide' | 'baru') => (asal === 'ide' ? 'Dari bank ide' : 'Usul baru')

  function buang(kunci: number) {
    toko.buang(kunci)
    // Tombol yang ditekan ikut hilang; fokus dipindah agar tidak kembali ke awal halaman.
    judulHalaman.value?.focus()
  }

  onMounted(toko.muat)

  return {
    toko,
    data,
    rencana,
    disetujui,
    akhir,
    palingAwal,
    bisaSetuju,
    namaHari,
    angkaHari,
    namaAsal,
    buang,
  }
}
