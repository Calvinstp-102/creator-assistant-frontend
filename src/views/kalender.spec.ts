import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../App.vue'
import { buatRouter } from '../router'
import { useAkunStore } from '../stores/akun'
import { useKalenderStore } from '../stores/kalender'

const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
// Zona di barat UTC.
const orang = { id: 1, nama: 'Ani', email: 'ani@example.com', zona_waktu: 'America/Los_Angeles' }

type Jawaban = [number, object?]
const data = (isi: unknown, kecukupan = 'cukup'): Jawaban => [
  200,
  { data: isi, meta: { ...meta, kecukupan } },
]
const sebulan = (items: unknown[], terpotong = false) =>
  data({ items, terpotong, momen: [], target: null }, items.length ? 'cukup' : 'kosong')
const gagal: Jawaban = [500, { kode: 'x', pesan: 'Server sibuk.' }]

const item = (id: number, judul: string, isi: object = {}) => ({
  id,
  judul,
  jadwal_pada: '2026-12-31',
  status: 'dijadwalkan',
  terbit_pada: null,
  video_id: null,
  ...isi,
})

const DESEMBER = 'GET /kalender/bulan?bulan=2026-12'
const JANUARI = 'GET /kalender/bulan?bulan=2027-01'

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /notifikasi?halaman=1': data(
      { items: [], halaman: 1, total_halaman: 1, total: 0, belum_dibaca: 0 },
      'kosong',
    ),
    'GET /kalender?halaman=1': data(
      { items: [], halaman: 1, total_halaman: 1, total: 0 },
      'kosong',
    ),
    [DESEMBER]: sebulan([item(4, 'Episode sambal')]),
    ...lain,
  }
  const minta: string[] = []
  /** Jawaban yang ditahan sampai dilepas. */
  const tahan = new Map<string, Promise<void>>()
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    minta.push(kunci)
    if (kunci === 'GET /csrf') return new Response(null, { status: 204 })
    const [status, isi] = rute[kunci] ?? gagal
    await tahan.get(kunci)
    return new Response(status === 204 ? null : JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  return { rute, minta, tahan }
}

async function buka(alamat = '/kalender') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body })
  await flushPromises()
  const klik = async (pemilih: string) => {
    await halaman.get(pemilih).trigger('click')
    await flushPromises()
  }
  const nilai = (nama: string) =>
    (halaman.get(`[name="${nama}"]`).element as HTMLInputElement).value
  return { halaman, klik, nilai }
}

const judulBulan = '#judul-bulan'
const tanggal = (iso: string) => `[data-tanggal="${iso}"]`

beforeEach(() => {
  // Di UTC sudah 1 Januari, di zona pengguna masih 31 Desember.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-01T03:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('kalender bulanan', () => {
  it('membuka bulan dan hari ini menurut zona pengguna, mulai Senin', async () => {
    server()
    const { halaman } = await buka()

    expect(halaman.get(judulBulan).text()).toBe('Desember 2026')
    expect(halaman.findAll('[data-tanggal]')).toHaveLength(31)
    // 1 Desember 2026 hari Selasa.
    expect(halaman.get(tanggal('2026-12-01')).attributes('style')).toContain('grid-column-start: 2')
    expect(halaman.get('[aria-current="date"]').text()).toContain('31')
    const isi = halaman.get(`${tanggal('2026-12-31')} [data-aksi="item"]`).text()
    expect(isi).toContain('Episode sambal')
    expect(isi).toContain('Dijadwalkan')
  })

  it('meletakkan item di tanggal terbit bila ada', async () => {
    server({
      [DESEMBER]: sebulan([item(5, 'Sudah', { status: 'terbit', terbit_pada: '2026-12-02' })]),
    })
    const { halaman } = await buka()

    expect(halaman.get(tanggal('2026-12-02')).text()).toContain('Sudah')
    expect(halaman.get(tanggal('2026-12-31')).text()).not.toContain('Sudah')
  })

  it('pindah melewati tahun, sampai bulan 28 hari', async () => {
    server({ [JANUARI]: sebulan([]), 'GET /kalender/bulan?bulan=2027-02': sebulan([]) })
    const { halaman, klik } = await buka()

    await klik('[data-aksi="bulan-depan"]')
    expect(halaman.get(judulBulan).text()).toBe('Januari 2027')
    expect(halaman.text()).toContain('Tidak ada episode di bulan ini.')

    await klik('[data-aksi="bulan-depan"]')
    expect(halaman.findAll('[data-tanggal]')).toHaveLength(28)

    await klik('[data-aksi="bulan-ini"]')
    expect(halaman.get(judulBulan).text()).toBe('Desember 2026')
  })

  it('mengisi form dari tanggal dan dari item', async () => {
    server()
    const { halaman, klik, nilai } = await buka()

    await klik(`${tanggal('2026-12-31')} [data-aksi="item"]`)
    expect(nilai('judul')).toBe('Episode sambal')
    expect(halaman.get('form h2').text()).toBe('Ubah episode')

    await klik(`${tanggal('2026-12-08')} [data-aksi="tanggal"]`)
    expect(halaman.get('form h2').text()).toBe('Tambah episode')
    expect(nilai('judul')).toBe('')
    expect(nilai('jadwal_pada')).toBe('2026-12-08')
    expect(document.activeElement).toBe(halaman.get('[name="judul"]').element)
  })

  it('mengisi Dijadwalkan untuk hari ini dan mendatang, Ide untuk tanggal lampau', async () => {
    server({ [JANUARI]: sebulan([]) })
    const { klik, nilai } = await buka()
    expect(nilai('status')).toBe('ide')

    await klik(`${tanggal('2026-12-31')} [data-aksi="tanggal"]`)
    expect(nilai('status')).toBe('dijadwalkan')

    await klik(`${tanggal('2026-12-30')} [data-aksi="tanggal"]`)
    expect(nilai('status')).toBe('ide')

    await klik('[data-aksi="bulan-depan"]')
    await klik(`${tanggal('2027-01-01')} [data-aksi="tanggal"]`)
    expect(nilai('status')).toBe('dijadwalkan')
  })

  it('gagal memuat bisa dicoba lagi, dan memberi tahu bila terpotong', async () => {
    const { rute } = server({ [DESEMBER]: gagal })
    const { halaman, klik } = await buka()
    expect(halaman.get('[role="alert"]').text()).toBe('Server sibuk.')
    expect(halaman.find('[data-tanggal]').exists()).toBe(false)

    rute[DESEMBER] = sebulan([item(4, 'Episode sambal')], true)
    await klik('[data-aksi="ulang-bulan"]')
    expect(halaman.find('[role="alert"]').exists()).toBe(false)
    expect(halaman.text()).toContain('hanya 200 pertama')
  })

  it('tidak membiarkan jawaban lambat menimpa bulan yang dibuka', async () => {
    const { tahan } = server({ [JANUARI]: sebulan([]) })
    let lepas = () => {}
    tahan.set(DESEMBER, new Promise<void>((r) => (lepas = r)))
    const { halaman, klik } = await buka()
    expect(halaman.text()).toContain('Memuat bulan...')

    await klik('[data-aksi="bulan-depan"]')
    lepas()
    await flushPromises()

    expect(halaman.get(judulBulan).text()).toBe('Januari 2027')
    expect(useKalenderStore().sebulan.isi?.data.items).toEqual([])
  })

  it('menyegarkan bulan dan daftar sesudah tambah, ubah, dan hapus', async () => {
    const { minta } = server({
      'POST /kalender': [201, { data: item(6, 'Baru'), meta }],
      'PATCH /kalender/4': data(item(4, 'Episode sambal')),
      'DELETE /kalender/4': [204],
    })
    const { halaman } = await buka()
    const toko = useKalenderStore()

    for (const aksi of [
      () => toko.buat(item(6, 'Baru') as never),
      () => toko.ubah(4, { judul: 'Ganti' }),
      () => toko.hapus(4),
    ]) {
      minta.length = 0
      await aksi()
      expect(minta).toContain(DESEMBER)
      expect(minta).toContain('GET /kalender?halaman=1')
    }
    halaman.unmount()
  })

  it('mengosongkan saat ganti akun', async () => {
    server()
    await buka()
    const toko = useKalenderStore()
    expect(toko.sebulan.isi).not.toBeNull()

    useAkunStore().pengguna = null
    await flushPromises()

    expect(toko.sebulan.isi).toBeNull()
    expect(toko.daftar.isi).toBeNull()
    expect(toko.bulan).toBe('')
  })
})

describe('jadwal dekat', () => {
  it('menampilkan notifikasi dengan jadwal, sisa hari, dan tautan kalender', async () => {
    const notifikasi = (id: number, sisa_hari: number) => ({
      id,
      jenis: 'jadwal_dekat',
      data: { kalender_item_id: 4, judul: 'Sambal', jadwal_pada: '2027-01-03', sisa_hari },
      dibaca_pada: null,
      dibuat_pada: '2026-12-31T03:00:00+00:00',
    })
    server({
      'GET /notifikasi?halaman=1': data({
        items: [notifikasi(1, 3), notifikasi(2, 0)],
        halaman: 1,
        total_halaman: 1,
        total: 2,
        belum_dibaca: 2,
      }),
    })
    const { halaman } = await buka('/notifikasi')

    expect(halaman.text()).toContain('Episode "Sambal" dijadwalkan 3 Januari 2027.')
    expect(halaman.text()).toContain('Tinggal 3 hari saat pengingat dibuat.')
    expect(halaman.text()).toContain('Pengingat dibuat pada hari jadwalnya.')
    expect(halaman.get('li a').attributes('href')).toBe('/kalender')
  })
})
