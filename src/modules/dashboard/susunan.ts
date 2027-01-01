// Urutan dan lebar kartu halaman Data per desain, mengikuti mockup "susunan bawaan".
// Kartu mockup yang datanya belum ada di API tidak dibuat; sisa barisnya dilebarkan.
import type { Desain } from '../../global/tema'

/** pv penayangan, wt waktu tonton, sd subscriber didapat, ts total subscriber, cpv dan cwt grafiknya. */
export type NamaKartu =
  'pv' | 'wt' | 'sd' | 'ts' | 'cpv' | 'cwt' | 'video' | 'hari' | 'target' | 'tanya' | 'pita'

/** Lebar dalam grid 12 kolom; kartu sekolom bertumpuk. Kolom yang kosong diisi tetangganya. */
export interface Kolom {
  lebar: number
  isi: NamaKartu[]
}

const k = (lebar: number, ...isi: NamaKartu[]): Kolom => ({ lebar, isi })

export const SUSUNAN: Record<Desain, Kolom[][]> = {
  sederhana: [
    [k(3, 'pv'), k(3, 'wt'), k(3, 'sd'), k(3, 'ts')],
    [k(12, 'cpv')],
    [k(12, 'cwt')],
    [k(12, 'video')],
    [k(4, 'hari'), k(4, 'target'), k(4, 'tanya')],
    [k(12, 'pita')],
  ],
  pita: [
    [k(12, 'cpv')],
    [k(3, 'pv'), k(3, 'wt'), k(3, 'sd'), k(3, 'ts')],
    [k(6, 'hari'), k(3, 'target'), k(3, 'tanya')],
    [k(12, 'pita')],
    [k(12, 'cwt')],
    [k(12, 'video')],
  ],
  'koran-data': [
    [k(3, 'pv', 'wt', 'sd', 'ts'), k(9, 'cpv')],
    [k(4, 'hari'), k(8, 'cwt')],
    [k(8, 'video'), k(4, 'target', 'tanya')],
    [k(12, 'pita')],
  ],
  'warung-pop': [
    [k(3, 'pv'), k(3, 'wt'), k(3, 'sd'), k(3, 'ts')],
    [k(8, 'cpv'), k(4, 'hari')],
    [k(4, 'target'), k(8, 'cwt')],
    [k(8, 'video'), k(4, 'tanya')],
    [k(12, 'pita')],
  ],
}
