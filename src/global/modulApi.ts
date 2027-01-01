// Modul dan menu: milik sendiri (/modul) dan milik semua akun (/kelola, khusus pengelola).
import { minta, objek, teksAtauKosong, type Penjaga } from './api'

export interface ModulSaya {
  id: string
  kode: string
  nama: string
  wajib: boolean
  butuh: string | null
  aktif_semua: boolean
  aktif_saya: boolean
  nyala: boolean
}

interface BarisMenu {
  id: string
  nama: string
  /** null: kepala kelompok. */
  alamat: string | null
  ikon: string | null
  modul: string | null
}
export interface MenuSaya extends BarisMenu {
  anak: BarisMenu[]
}

export interface ModulMenu {
  pengelola: boolean
  modul: ModulSaya[]
  menu: MenuSaya[]
}

export interface ModulKelola {
  id: string
  kode: string
  nama: string
  aktif: boolean
  wajib: boolean
  butuh: string | null
  bawaan: boolean
}

export interface SubMenuKelola extends BarisMenu {
  aktif: boolean
}
export interface MenuKelola extends SubMenuKelola {
  anak: SubMenuKelola[]
}

export interface IsianMenu {
  nama: string
  induk_id: string | null
  modul: string | null
  alamat: string | null
  ikon: string | null
}

const larik = <T>(nilai: unknown, penjaga: Penjaga<T>): nilai is T[] =>
  Array.isArray(nilai) && nilai.every(penjaga)

function modulSaya(nilai: unknown): nilai is ModulSaya {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    typeof nilai.kode === 'string' &&
    typeof nilai.nama === 'string' &&
    typeof nilai.wajib === 'boolean' &&
    teksAtauKosong(nilai.butuh) &&
    typeof nilai.aktif_semua === 'boolean' &&
    typeof nilai.aktif_saya === 'boolean' &&
    typeof nilai.nyala === 'boolean'
  )
}

// Ikon tidak dicocokkan dengan daftarnya: satu ikon asing tidak boleh mematikan seluruh menu.
function barisMenu(nilai: unknown): nilai is BarisMenu {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    typeof nilai.nama === 'string' &&
    teksAtauKosong(nilai.alamat) &&
    teksAtauKosong(nilai.ikon) &&
    teksAtauKosong(nilai.modul)
  )
}

const menuSaya = (nilai: unknown): nilai is MenuSaya =>
  objek(nilai) && larik(nilai.anak, barisMenu) && barisMenu(nilai)

function modulMenu(nilai: unknown): nilai is ModulMenu {
  return (
    objek(nilai) &&
    typeof nilai.pengelola === 'boolean' &&
    larik(nilai.modul, modulSaya) &&
    larik(nilai.menu, menuSaya)
  )
}

function modulKelola(nilai: unknown): nilai is ModulKelola {
  return (
    objek(nilai) &&
    typeof nilai.id === 'string' &&
    typeof nilai.kode === 'string' &&
    typeof nilai.nama === 'string' &&
    typeof nilai.aktif === 'boolean' &&
    typeof nilai.wajib === 'boolean' &&
    teksAtauKosong(nilai.butuh) &&
    typeof nilai.bawaan === 'boolean'
  )
}

const subMenuKelola = (nilai: unknown): nilai is SubMenuKelola =>
  objek(nilai) && typeof nilai.aktif === 'boolean' && barisMenu(nilai)

const menuKelola = (nilai: unknown): nilai is MenuKelola =>
  objek(nilai) && larik(nilai.anak, subMenuKelola) && subMenuKelola(nilai)

const daftarModul = (nilai: unknown): nilai is { modul: ModulKelola[] } =>
  objek(nilai) && larik(nilai.modul, modulKelola)
const daftarMenu = (nilai: unknown): nilai is { menu: MenuKelola[] } =>
  objek(nilai) && larik(nilai.menu, menuKelola)

export const api = {
  modul: () => minta('GET', '/modul', modulMenu),
  aturModul: (id: string, aktif: boolean) => minta('PUT', `/modul/${id}`, modulMenu, { aktif }),

  kelolaModul: () => minta('GET', '/kelola/modul', daftarModul),
  tambahModul: (isi: { kode: string; nama: string }) =>
    minta('POST', '/kelola/modul', daftarModul, isi),
  ubahModul: (id: string, isi: { nama?: string; aktif?: boolean }) =>
    minta('PATCH', `/kelola/modul/${id}`, daftarModul, isi),
  hapusModul: (id: string) => minta('DELETE', `/kelola/modul/${id}`, daftarModul),

  kelolaMenu: () => minta('GET', '/kelola/menu', daftarMenu),
  tambahMenu: (isi: IsianMenu) => minta('POST', '/kelola/menu', daftarMenu, isi),
  ubahMenu: (id: string, isi: Partial<IsianMenu & { aktif: boolean }>) =>
    minta('PATCH', `/kelola/menu/${id}`, daftarMenu, isi),
  urutkanMenu: (induk_id: string | null, urutan: string[]) =>
    minta('PUT', '/kelola/menu/urutan', daftarMenu, { induk_id, urutan }),
  hapusMenu: (id: string) => minta('DELETE', `/kelola/menu/${id}`, daftarMenu),
}
