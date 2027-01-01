// Variabel global: daftar modul, sakelarnya, dan bentuk yang disediakan app.ts tiap modul.
import { MODUL } from '../modules'
import type IkonGaris from './components/IkonGaris.vue'

export type NamaModul = 'akun' | 'kanal' | keyof typeof MODUL

export function modulAktif(nama: NamaModul): boolean {
  if (nama === 'akun' || nama === 'kanal') return true
  if (nama === 'episode') return MODUL.episode && MODUL.rencana
  return MODUL[nama]
}

export interface ItemMenu {
  ke: string
  nama: string
  ikon: InstanceType<typeof IkonGaris>['$props']['nama']
  urut: number
  /** Halaman tanpa tombol sendiri yang menyalakan menu ini. */
  juga?: string[]
  /** Semua halaman yang alamatnya berawalan ini juga menyalakannya. */
  awalan?: string
  /** Hanya tampil selama modul ini mati. */
  tanpa?: NamaModul
}

/** Yang dipasang global/app.vue sekali saat dibuat. */
export interface Pasangan {
  /** Kosongkan store saat akun berganti; berjalan juga untuk modul yang mati. */
  kosongkan?: () => void
  /** Akun ini yang masuk sekarang. */
  masukSebagai?: (id: string) => void
  /** Muat data sesudah masuk dan setuju; hanya modul aktif. */
  sesudahMasuk?: () => void
  /** true bila menutup tab akan menghilangkan ubahan. */
  belumDisimpan?: () => boolean
}

export interface ModulApp {
  nama: NamaModul
  menu?: ItemMenu[]
  pasang: () => Pasangan
}
