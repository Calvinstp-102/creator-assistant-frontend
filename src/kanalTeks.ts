import type { SebabRekam } from './api/klien'

export const PESAN_REKAM: Record<SebabRekam, string> = {
  gagal_google: 'Google tidak dapat dihubungi.',
  kuota_google: 'Jatah permintaan ke Google sedang habis.',
  ditolak_google: 'Google menolak permintaan.',
  galat_lain: 'Terjadi kesalahan di aplikasi.',
}
