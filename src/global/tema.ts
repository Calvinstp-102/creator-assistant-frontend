// Pilihan mode (terang/gelap) dan desain diingat per perangkat.
// public/tema-awal.js memasangnya sebelum halaman digambar.
import { ref } from 'vue'

export const TEMA = { sistem: 'Ikut sistem', terang: 'Terang', gelap: 'Gelap' } as const
export type Tema = keyof typeof TEMA

const KUNCI = 'tema'

function baca(): Tema {
  try {
    const nilai = localStorage.getItem(KUNCI)
    return nilai === 'terang' || nilai === 'gelap' ? nilai : 'sistem'
  } catch {
    // Penyimpanan diblokir: ikut sistem.
    return 'sistem'
  }
}

export const tema = ref<Tema>(baca())

export function pilihTema(baru: Tema): void {
  tema.value = baru
  if (baru === 'sistem') delete document.documentElement.dataset.tema
  else document.documentElement.dataset.tema = baru
  try {
    localStorage.setItem(KUNCI, baru)
  } catch {
    // Tidak tersimpan; tetap berlaku sampai halaman ditutup.
  }
}

export function gantiTema(): void {
  const urut = Object.keys(TEMA) as Tema[]
  pilihTema(urut[(urut.indexOf(tema.value) + 1) % urut.length]!)
}

/** Warna, huruf, dan bentuknya ada di ./tema/<kunci>.css. Yang pertama adalah default. */
export const DESAIN = {
  sederhana: 'Sederhana',
  pita: 'Pita',
  'koran-data': 'Koran data',
  'warung-pop': 'Warung pop',
  klasik: 'Klasik',
} as const
export type Desain = keyof typeof DESAIN

/** Desain yang pitanya gelap di kedua mode. */
export const PITA_GELAP: readonly Desain[] = ['pita', 'klasik']

const KUNCI_DESAIN = 'desain'

function bacaDesain(): Desain {
  try {
    const nilai = localStorage.getItem(KUNCI_DESAIN)
    return nilai !== null && Object.hasOwn(DESAIN, nilai) ? (nilai as Desain) : 'sederhana'
  } catch {
    // Penyimpanan diblokir: default.
    return 'sederhana'
  }
}

export const desain = ref<Desain>(bacaDesain())
document.documentElement.dataset.desain = desain.value

export function pilihDesain(baru: Desain): void {
  desain.value = baru
  document.documentElement.dataset.desain = baru
  try {
    localStorage.setItem(KUNCI_DESAIN, baru)
  } catch {
    // Tidak tersimpan; tetap berlaku sampai halaman ditutup.
  }
}
