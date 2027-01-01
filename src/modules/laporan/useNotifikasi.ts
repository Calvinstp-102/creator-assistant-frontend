import { onMounted, ref } from 'vue'
import { pesanGalat } from '../../global/api'
import { modulAktif, type NamaModul } from '../../global/app'
import { angka, NAMA_TAHAP, tanggalData, waktuZona } from '../../global/format'
import { useAkunStore } from '../akun/stores/akun'
import { type Notifikasi } from './api'
import { useNotifikasiStore } from './stores/notifikasi'

export const JENIS: Record<Notifikasi['jenis'], string> = {
  laporan_siap: 'Laporan siap',
  lama_tidak_upload: 'Lama tidak mengunggah',
  kanal_terputus: 'Kanal terputus',
  jadwal_dekat: 'Jadwal dekat',
  tahap_tenggat: 'Tenggat tahap',
  ide_lama: 'Ide lama',
  momen_dekat: 'Momen dekat',
  target_belum: 'Target belum tercapai',
  tonggak_subscriber: 'Tonggak subscriber',
}

/** Tautan hanya ke halaman modul yang aktif. */
const ke = (modul: NamaModul, tujuan: string, tautan: string) =>
  modulAktif(modul) ? { tujuan, tautan } : {}
const keJadwal = () => ke('rencana', '/kalender', 'Lihat jadwal')

/** null berarti episodenya sudah dihapus: jangan menaut ke halaman yang tidak ada. */
const keEpisode = (id: string | null) =>
  id === null || !modulAktif('episode')
    ? keJadwal()
    : { tujuan: `/episode/${id}`, tautan: 'Buka episode' }

export function useNotifikasi() {
  const data = useNotifikasiStore()
  const akun = useAkunStore()
  const galat = ref('')
  const mengirim = ref(false)

  const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu)

  function isi(n: Notifikasi): { teks: string; tujuan?: string; tautan?: string } {
    switch (n.jenis) {
      case 'laporan_siap':
        return {
          teks: `Laporan mingguan siap, untuk minggu mulai ${tanggalData(n.data.minggu)}.`,
          tujuan: '/laporan',
          tautan: 'Lihat laporan',
        }
      case 'lama_tidak_upload':
        return {
          teks: `Sudah ${n.data.hari} hari sejak episode terakhir terbit (${tanggalData(n.data.terakhir_terbit)}).`,
          ...keJadwal(),
        }
      case 'kanal_terputus':
        return {
          teks: `Kanal terputus. Datanya dihapus pada ${waktu(n.data.dihapus_pada)} bila tidak disambung lagi.`,
          ...ke('kanal', '/kanal?tab=sambungan', 'Buka Sambungan'),
        }
      case 'jadwal_dekat':
        return {
          teks: `Episode "${n.data.judul}" dijadwalkan ${tanggalData(n.data.jadwal_pada)}. ${
            n.data.sisa_hari === 0
              ? 'Pengingat dibuat pada hari jadwalnya.'
              : `Tinggal ${n.data.sisa_hari} hari saat pengingat dibuat.`
          }`,
          ...keEpisode(n.data.kalender_item_id),
        }
      case 'tahap_tenggat':
        return {
          teks: `Tahap ${NAMA_TAHAP[n.data.tahap]} untuk episode "${n.data.judul}" bertenggat ${tanggalData(n.data.tenggat)}.`,
          ...keEpisode(n.data.kalender_item_id),
        }
      case 'ide_lama':
        return {
          teks: `Ide "${n.data.judul}" sudah ${n.data.hari} hari tidak disentuh.`,
          ...ke('episode', '/ide', 'Buka bank ide'),
        }
      case 'momen_dekat':
        return {
          teks: `${n.data.nama} jatuh pada ${tanggalData(n.data.tanggal)}${
            n.data.perkiraan ? ' (perkiraan)' : ''
          }. ${
            n.data.hari_lagi === 0
              ? 'Pengingat dibuat pada harinya.'
              : `Masih ${n.data.hari_lagi} hari saat pengingat dibuat, bisa jadi bahan episode.`
          }`,
          ...keJadwal(),
        }
      case 'target_belum':
        return {
          teks: `Target ${n.data.periode === 'minggu' ? 'mingguan' : 'bulanan'}: ${angka(n.data.terbit)} dari ${angka(n.data.target)} episode sudah terbit saat pengingat dibuat. Periodenya sampai ${tanggalData(n.data.sampai)}, pelan-pelan saja.`,
          ...keJadwal(),
        }
      case 'tonggak_subscriber':
        return {
          teks: `Selamat! Kanal Anda sudah mencapai ${angka(n.data.jumlah)} subscriber.`,
          ...ke('dashboard', '/', 'Buka Beranda'),
        }
    }
  }

  async function tandai(id: string) {
    mengirim.value = true
    galat.value = ''
    await data.tandai(id).catch((e: unknown) => (galat.value = pesanGalat(e)))
    mengirim.value = false
  }

  onMounted(() => data.keHalaman(1))

  return { data, galat, mengirim, waktu, isi, tandai }
}
