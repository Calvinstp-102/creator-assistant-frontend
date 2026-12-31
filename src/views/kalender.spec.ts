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
  tahap: [],
  ...isi,
})

const DESEMBER = 'GET /kalender/bulan?bulan=2026-12'
const JANUARI = 'GET /kalender/bulan?bulan=2027-01'

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /kalender/tertunggak': data({ items: [], terpotong: false }),
    'GET /notifikasi?halaman=1': data(
      { items: [], halaman: 1, total_halaman: 1, total: 0, belum_dibaca: 0 },
      'kosong',
    ),
    'GET /kalender?halaman=1': data(
      { items: [], halaman: 1, total_halaman: 1, total: 0 },
      'kosong',
    ),
    [DESEMBER]: sebulan([item(4, 'Episode sambal')]),
    [JANUARI]: sebulan([]),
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

const judulPapan = '#judul-papan'
const tanggal = (iso: string) => `[data-tanggal="${iso}"]`
const strip = (id: number) => `[data-item="${id}"]`
const tahap = (nama: string, tenggat: string, selesai_pada: string | null = null) => ({
  tahap: nama,
  tenggat,
  selesai_pada,
})

beforeEach(() => {
  // Di UTC sudah 1 Januari, di zona pengguna masih 31 Desember.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-01T03:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('papan jadwal', () => {
  it('membuka 22 hari di sekitar hari ini menurut zona pengguna', async () => {
    server()
    const { halaman } = await buka()

    expect(halaman.get(judulPapan).text()).toBe('26 Desember sampai 16 Januari 2027')
    expect(halaman.findAll('[data-tanggal]')).toHaveLength(22)
    expect(halaman.get('[aria-current="date"]').attributes('data-tanggal')).toBe('2026-12-31')
    const isi = halaman.get(strip(4)).text()
    expect(isi).toContain('Episode sambal')
    expect(isi).toContain('Status Dijadwalkan.')
  })

  it('menggambar tahap lintas bulan dan menandai yang lewat tenggat', async () => {
    server({
      [DESEMBER]: sebulan([]),
      [JANUARI]: sebulan([
        item(5, 'Servis AC', {
          jadwal_pada: '2027-01-02',
          tahap: [
            tahap('riset', '2026-12-26', '2026-12-26T03:00:00+00:00'),
            tahap('edit', '2026-12-30'),
          ],
        }),
      ]),
    })
    const { halaman } = await buka()
    const isi = halaman.get(strip(5))

    expect(isi.classes()).toContain('lewat')
    expect(isi.findAll('i').map((s) => s.classes()[0])).toEqual(['ok', 'telat', 'biasa'])
    expect(isi.get('.telat').text()).toContain('lewat tenggat')
    // Mulai 26 Desember (kolom pertama), sampai tanggal terbit.
    expect(isi.attributes('style')).toContain('--s: 0')
    expect(isi.attributes('style')).toContain('--n: 8')
  })

  it('memberi baris tahap bertumpuk tinggi setidaknya seisinya di papan tegak', async () => {
    server({
      [DESEMBER]: sebulan([
        item(5, 'Lama', {
          jadwal_pada: '2026-11-21',
          tahap: [tahap('riset', '2026-11-16'), tahap('edit', '2026-11-19')],
        }),
      ]),
    })
    const { halaman } = await buka()

    expect(halaman.get(strip(5)).attributes('style')).toContain(
      '--brs: minmax(min-content, 1fr) minmax(0, 3fr)',
    )
  })

  it('menampilkan pesan gagal simpan di dalam form, lalu menghapusnya saat batal', async () => {
    server({
      'POST /kalender': [422, { kode: 'validasi', pesan: 'Judul wajib diisi.' }],
    })
    const { halaman } = await buka()

    await halaman.get('[name="judul"]').setValue('Baru')
    await halaman.get('form').trigger('submit')
    await flushPromises()
    expect(halaman.get('form [role="alert"]').text()).toBe('Judul wajib diisi.')
    expect(halaman.findAll('[role="alert"]')).toHaveLength(1)

    await halaman.get(tanggal('2027-01-08')).trigger('click')
    expect(halaman.find('[role="alert"]').exists()).toBe(false)
  })

  it('meletakkan item di tanggal terbit bila ada', async () => {
    server({
      [DESEMBER]: sebulan([item(5, 'Sudah', { status: 'terbit', terbit_pada: '2026-12-28' })]),
    })
    const { halaman } = await buka()

    expect(halaman.get(strip(5)).attributes('style')).toContain('--s: 2')
  })

  it('menggeser seminggu, mengambil bulan yang perlu, lalu kembali ke hari ini', async () => {
    const { minta } = server({ 'GET /kalender/bulan?bulan=2027-02': sebulan([]) })
    const { halaman, klik } = await buka()

    minta.length = 0
    await klik('[data-aksi="maju"]')
    await klik('[data-aksi="maju"]')
    expect(halaman.get(judulPapan).text()).toBe('9 Januari sampai 30 Januari 2027')
    expect(minta).toContain('GET /kalender/bulan?bulan=2027-02')
    expect(halaman.text()).toContain('Tidak ada episode di rentang tanggal ini.')

    await klik('[data-aksi="kini"]')
    expect(halaman.get(judulPapan).text()).toBe('26 Desember sampai 16 Januari 2027')
  })

  it('mengisi form dari tanggal dan dari strip', async () => {
    server({ 'GET /kalender/4/tahap': data({ items: [] }) })
    const { halaman, klik, nilai } = await buka()

    await klik(strip(4))
    expect(nilai('judul')).toBe('Episode sambal')
    expect(halaman.get('form h2').text()).toBe('Ubah episode')
    expect(halaman.get(strip(4)).attributes('aria-expanded')).toBe('true')

    await klik(tanggal('2027-01-08'))
    expect(halaman.get('form h2').text()).toBe('Tambah episode')
    expect(nilai('judul')).toBe('')
    expect(nilai('jadwal_pada')).toBe('2027-01-08')
    expect(document.activeElement).toBe(halaman.get('[name="judul"]').element)
  })

  it('mengisi Dijadwalkan untuk hari ini dan mendatang, Ide untuk tanggal lampau', async () => {
    server()
    const { klik, nilai } = await buka()
    expect(nilai('status')).toBe('ide')

    await klik(tanggal('2026-12-31'))
    expect(nilai('status')).toBe('dijadwalkan')

    await klik(tanggal('2026-12-30'))
    expect(nilai('status')).toBe('ide')

    await klik(tanggal('2027-01-01'))
    expect(nilai('status')).toBe('dijadwalkan')
  })

  it('menaruh episode tanpa jadwal di Belum berjadwal', async () => {
    server({
      'GET /kalender?halaman=1': data({
        items: [item(9, 'Tukang cukur', { jadwal_pada: null, status: 'ide' })],
        halaman: 1,
        total_halaman: 1,
        total: 1,
      }),
    })
    const { halaman } = await buka()

    expect(halaman.get('[data-aksi="belum-berjadwal"]').text()).toBe('Tukang cukur')
  })

  it('gagal memuat bisa dicoba lagi, dan memberi tahu bila terpotong', async () => {
    const { rute } = server({ [DESEMBER]: gagal })
    const { halaman, klik } = await buka()
    expect(halaman.get('[role="alert"]').text()).toBe('Server sibuk.')
    expect(halaman.find('[data-tanggal]').exists()).toBe(false)

    rute[DESEMBER] = sebulan([item(4, 'Episode sambal')], true)
    await klik('[data-aksi="ulang-papan"]')
    expect(halaman.find('[role="alert"]').exists()).toBe(false)
    expect(halaman.text()).toContain('hanya 200 pertama')
  })

  it('tidak membiarkan jawaban lambat menimpa rentang yang dibuka', async () => {
    const { tahan } = server({ 'GET /kalender/bulan?bulan=2027-02': sebulan([]) })
    let lepas = () => {}
    tahan.set(DESEMBER, new Promise<void>((r) => (lepas = r)))
    const { halaman, klik } = await buka()
    expect(halaman.text()).toContain('Memuat jadwal...')

    for (let i = 0; i < 3; i++) await klik('[data-aksi="maju"]')
    lepas()
    await flushPromises()

    expect(halaman.get(judulPapan).text()).toBe('16 Januari sampai 6 Februari 2027')
    expect(useKalenderStore().papan.isi?.data.items).toEqual([])
  })

  it('menyegarkan papan dan daftar sesudah tambah, ubah, dan hapus', async () => {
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
    expect(toko.papan.isi).not.toBeNull()

    useAkunStore().pengguna = null
    await flushPromises()

    expect(toko.papan.isi).toBeNull()
    expect(toko.daftar.isi).toBeNull()
    expect(toko.awalPapan).toBe('')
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
