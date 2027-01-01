// Pilihan tema diingat per perangkat. public/tema-awal.js memasangnya sebelum halaman digambar.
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
