// Urutan dan lebar kartu halaman Data per desain, mengikuti mockup "susunan bawaan".
// Kartu mockup yang datanya belum ada di API tidak dibuat; sisa barisnya dilebarkan.
import type { Desain } from '../../global/tema'
import type { JenisBawaan, LebarWidget, WidgetBawaan } from './api'

/** Kartu sekolom bertumpuk. Kolom yang kosong diisi tetangganya. */
export interface Kolom {
  lebar: LebarWidget
  isi: JenisBawaan[]
}

const k = (lebar: LebarWidget, ...isi: JenisBawaan[]): Kolom => ({ lebar, isi })

export const SUSUNAN: Record<Desain, Kolom[][]> = {
  sederhana: [
    [k(3, 'pv'), k(3, 'wt'), k(3, 'sd'), k(3, 'ts')],
    [k(12, 'cpv')],
    [k(6, 'cwt'), k(6, 'subhari')],
    [k(12, 'video')],
    [k(4, 'hari'), k(4, 'target'), k(4, 'tanya')],
    [k(12, 'pita')],
  ],
  pita: [
    [k(12, 'cpv')],
    [k(3, 'pv'), k(3, 'wt'), k(3, 'sd'), k(3, 'ts')],
    [k(6, 'hari'), k(3, 'target'), k(3, 'tanya')],
    [k(12, 'pita')],
    [k(6, 'cwt'), k(6, 'subhari')],
    [k(12, 'video')],
  ],
  'koran-data': [
    [k(3, 'pv', 'wt', 'sd', 'ts'), k(9, 'cpv')],
    [k(4, 'hari'), k(4, 'cwt'), k(4, 'subhari')],
    [k(8, 'video'), k(4, 'target', 'tanya')],
    [k(12, 'pita')],
  ],
  'warung-pop': [
    [k(3, 'pv'), k(3, 'wt'), k(3, 'sd'), k(3, 'ts')],
    [k(8, 'cpv'), k(4, 'hari')],
    [k(4, 'target'), k(4, 'cwt'), k(4, 'subhari')],
    [k(8, 'video'), k(4, 'tanya')],
    [k(12, 'pita')],
  ],
}

/** Susunan pengguna tidak mengenal kartu bertumpuk, jadi kolom Koran data dijadikan baris penuh. */
const DATAR_KORAN: [JenisBawaan, LebarWidget][] = [
  ['pv', 3],
  ['wt', 3],
  ['sd', 3],
  ['ts', 3],
  ['cpv', 12],
  ['hari', 4],
  ['cwt', 4],
  ['subhari', 4],
  ['video', 12],
  ['target', 6],
  ['tanya', 6],
  ['pita', 12],
]

/** Bawaan desain sebagai daftar urut, titik awal saat pengguna mulai mengatur. */
export function susunanDatar(desain: Desain): WidgetBawaan[] {
  if (desain === 'koran-data') return DATAR_KORAN.map(([jenis, lebar]) => ({ jenis, lebar }))
  return SUSUNAN[desain].flatMap((baris) =>
    baris.flatMap(({ lebar, isi }) => isi.map((jenis) => ({ jenis, lebar }))),
  )
}
