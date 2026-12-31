import { describe, expect, it } from 'vitest'
import type { ItemBulan, NamaTahap } from './api/klien'
import { potong, strip, tambahHari } from './jadwal'

const AWAL = '2026-12-26'
const JUMLAH = 22

const episode = (jadwal_pada: string, tahap: [NamaTahap, string][], status = 'dijadwalkan') =>
  ({
    id: 1,
    judul: 'Sambal',
    jadwal_pada,
    status,
    terbit_pada: null,
    video_id: null,
    tahap: tahap.map(([nama, tenggat]) => ({ tahap: nama, tenggat, selesai_pada: null })),
  }) as ItemBulan

/** Kolom awal tiap tahap, dibaca dari ukuran kolom. */
function posisi(item: ItemBulan, hariIni = AWAL) {
  const p = potong(strip(item, hariIni), AWAL, JUMLAH)!
  let kolom = p.mulai
  const hasil: Record<string, number> = {}
  p.sel.forEach((isi, i) => {
    for (const s of isi) hasil[s.kunci] = kolom
    kolom += p.ukuran[i]!
  })
  expect(kolom - p.mulai).toBe(p.lebar)
  expect(kolom).toBeLessThanOrEqual(JUMLAH)
  return hasil
}

describe('posisi tahap di papan', () => {
  it('terbit di kolom terakhir tetap di tanggalnya', () => {
    const terakhir = tambahHari(AWAL, JUMLAH - 1)
    expect(posisi(episode(terakhir, []))).toEqual({ terbit: JUMLAH - 1 })
    expect(posisi(episode(terakhir, [['unggah', tambahHari(terakhir, -1)]]))).toEqual({
      unggah: JUMLAH - 2,
      terbit: JUMLAH - 1,
    })
  })

  it('dua tahap lewat sebelum jendela berbagi kolom pertama', () => {
    const item = episode('2026-12-31', [
      ['riset', '2026-12-20'],
      ['rekam', '2026-12-22'],
    ])
    expect(posisi(item)).toEqual({ riset: 0, rekam: 0, terbit: 5 })
  })

  it('dua tahap bertanggal sama tidak menggeser yang lain', () => {
    const item = episode('2027-01-02', [
      ['riset', '2026-12-28'],
      ['rekam', '2026-12-28'],
    ])
    expect(posisi(item)).toEqual({ riset: 2, rekam: 2, terbit: 7 })
  })

  it('tahap episode batal bukan selesai', () => {
    const s = strip(episode('2027-01-02', [['riset', '2026-12-20']], 'batal'), AWAL)
    expect(s.sel.map((t) => t.keadaan)).toEqual(['batal', 'batal'])
    expect(s.lewat).toBe(false)
  })
})
