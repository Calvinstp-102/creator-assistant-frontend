import { modulSaya, u } from '../uji'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { type ItemBulan, type NamaTahap } from './api'
import { agenda, rentangPapan, seninDari, strip } from './jadwal'
import { useModulStore } from './stores/modul'

const HARI_INI = '2026-12-31'

const episode = (jadwal_pada: string, tahap: [NamaTahap, string][], status = 'dijadwalkan') =>
  ({
    id: u(1),
    judul: 'Sambal',
    jadwal_pada,
    status,
    terbit_pada: null,
    video_id: null,
    tahap: tahap.map(([nama, tenggat]) => ({ tahap: nama, tenggat, selesai_pada: null })),
  }) as ItemBulan

beforeEach(() => {
  setActivePinia(createPinia())
  useModulStore().isi = modulSaya()
})

describe('minggu dan rentang', () => {
  it('mencari Senin, juga dari hari Minggu', () => {
    expect(seninDari('2026-12-28')).toBe('2026-12-28')
    expect(seninDari('2027-01-03')).toBe('2026-12-28')
  })

  it('mencakup minggu yang tampil dan bulan dari hari Minggunya', () => {
    expect(rentangPapan('2026-12-28')).toEqual({ awal: '2026-12-28', jumlah: 35 })
    expect(rentangPapan('2027-01-11')).toEqual({ awal: '2027-01-01', jumlah: 31 })
  })
})

describe('agenda', () => {
  it('mengelompokkan tahap dan terbit per tanggal', () => {
    const hasil = agenda(
      [
        episode('2027-01-02', [
          ['riset', '2026-12-28'],
          ['rekam', '2026-12-28'],
        ]),
      ],
      HARI_INI,
    )
    expect(hasil.get('2026-12-28')!.map((a) => [a.sel.kunci, a.sel.keadaan])).toEqual([
      ['riset', 'telat'],
      ['rekam', 'telat'],
    ])
    expect(hasil.get('2027-01-02')!.map((a) => a.sel.kunci)).toEqual(['terbit'])
  })

  it('tahap episode batal bukan selesai', () => {
    const s = strip(episode('2027-01-02', [['riset', '2026-12-20']], 'batal'), HARI_INI)
    expect(s.sel.map((t) => t.keadaan)).toEqual(['batal', 'batal'])
    expect(s.lewat).toBe(false)
  })
})
