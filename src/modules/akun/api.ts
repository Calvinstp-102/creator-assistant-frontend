// Endpoint, bentuk, dan pemeriksa jawaban modul ini. Bentuk mengikuti docs/openapi.yaml.
import {
  type PeriodeTarget,
  objek,
  angkaAtauKosong,
  hasilCabut,
  periodeTarget,
  panggil,
  minta,
} from '../../global/api'

export interface Pengguna {
  id: string
  nama: string
  email: string
  zona_waktu: string
  /** true bila versi kebijakan dan ketentuan yang berlaku belum disetujui. */
  perlu_setuju: boolean
  versi_ketentuan: number
}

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

export const api = {
  terimaUndangan: (isi: { token: string; nama: string; sandi: string; setuju: true }) =>
    minta('POST', '/undangan/terima', pengguna, isi),
  setujui: (versi: number) => minta('POST', '/persetujuan', pengguna, { versi }),
  masuk: (isi: { email: string; sandi: string }) => minta('POST', '/login', pengguna, isi),
  keluar: async () => void (await panggil('POST', '/logout')),
  saya: () => minta('GET', '/saya', pengguna),
  hapusAkun: (sandi: string) => minta('DELETE', '/akun', hasilCabut, { sandi }),
  gantiSandi: async (sandi_lama: string, sandi_baru: string) =>
    void (await panggil('PUT', '/sandi', { sandi_lama, sandi_baru })),
  pengaturan: () => minta('GET', '/pengaturan', pengaturan),
  simpanPengaturan: (isi: Pengaturan) => minta('PUT', '/pengaturan', pengaturan, isi),
}
