// Urutan dan lebar kartu bawaan Beranda dan Angka per desain, mengikuti mockup "susunan bawaan".
// Kartu mockup yang datanya belum ada di API tidak dibuat; sisa barisnya dilebarkan.
import type { Desain } from '../../global/tema'
import type { JenisBawaan, LebarWidget, WidgetBawaan } from './api'

/** Kartu sekolom bertumpuk. Kolom yang kosong diisi tetangganya. */
export interface Kolom {
  lebar: LebarWidget
  isi: JenisBawaan[]
}

const k = (lebar: LebarWidget, ...isi: JenisBawaan[]): Kolom => ({ lebar, isi })

const RINGKAS = [k(3, 'pv'), k(3, 'wt'), k(3, 'sd'), k(3, 'ts')]

/** Tanpa kartu bertumpuk: papan widget pengguna tidak mengenalnya (lihat susunanDatar). */
export const BERANDA: Record<Desain, Kolom[][]> = {
  sederhana: [RINGKAS, [k(4, 'hari'), k(4, 'target'), k(4, 'tanya')], [k(12, 'pita')]],
  pita: [RINGKAS, [k(6, 'hari'), k(3, 'target'), k(3, 'tanya')], [k(12, 'pita')]],
  'koran-data': [RINGKAS, [k(8, 'hari'), k(4, 'target')], [k(12, 'pita')], [k(12, 'tanya')]],
  'warung-pop': [RINGKAS, [k(4, 'hari'), k(4, 'target'), k(4, 'tanya')], [k(12, 'pita')]],
}

export const ANGKA: Record<Desain, Kolom[][]> = {
  sederhana: [[k(12, 'cpv')], [k(6, 'cwt'), k(6, 'subhari')], [k(12, 'video')]],
  pita: [[k(12, 'cpv')], [k(6, 'cwt'), k(6, 'subhari')], [k(12, 'video')]],
  'koran-data': [[k(12, 'cpv')], [k(8, 'video'), k(4, 'cwt', 'subhari')]],
  'warung-pop': [[k(12, 'cpv')], [k(6, 'cwt'), k(6, 'subhari')], [k(12, 'video')]],
}

/** Bawaan Beranda sebagai daftar urut, titik awal saat pengguna mulai mengatur. */
export const susunanDatar = (desain: Desain): WidgetBawaan[] =>
  BERANDA[desain].flatMap((baris) =>
    baris.flatMap(({ lebar, isi }) => isi.map((jenis) => ({ jenis, lebar }))),
  )
