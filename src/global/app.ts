// Sakelar modul dan bentuk yang disediakan app.ts tiap modul.
import { useModulStore } from './stores/modul'

/** Modul bawaan. Modul tambahan dikenali dari nama foldernya. */
export type NamaModul = 'akun' | 'kanal' | 'dashboard' | 'laporan' | 'tanya' | 'rencana' | 'episode'

/** Dipanggil di dalam setup atau computed, bukan saat berkas dimuat: isinya per akun. */
export const modulAktif = (nama: NamaModul): boolean => useModulStore().nyala(nama)

/** Yang dipasang global/app.vue sekali saat dibuat. */
export interface Pasangan {
  /** Kosongkan store saat akun berganti; berjalan juga untuk modul yang mati. */
  kosongkan?: () => void
  /** Akun ini yang masuk sekarang. */
  masukSebagai?: (id: string) => void
  /** Muat data sesudah masuk dan setuju, atau sesudah modulnya dinyalakan. */
  sesudahMasuk?: () => void
  /** true bila menutup tab akan menghilangkan ubahan. */
  belumDisimpan?: () => boolean
}

/** Ekspor bawaan modules/<kode>/app.ts. */
export interface ModulApp {
  pasang: () => Pasangan
}

declare module 'vue-router' {
  interface RouteMeta {
    perluMasuk?: boolean
    /** Kode modul pemilik rute; diisi global/routes.ts. */
    modul?: string
    /** Penampung alamat yang tidak dikenal. */
    takAda?: boolean
  }
}
