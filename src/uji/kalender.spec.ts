import { modulSaya, u } from './'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { useAkunStore } from '../modules/akun/stores/akun'
import { useKalenderStore } from '../modules/rencana/stores/kalender'

const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
// Zona di barat UTC.
const orang = {
  id: u(1),
  nama: 'Ani',
  email: 'ani@example.com',
  zona_waktu: 'America/Los_Angeles',
  perlu_setuju: false,
  versi_ketentuan: 1,
}

type Jawaban = [number, object?]
const data = (isi: unknown, kecukupan = 'cukup'): Jawaban => [
  200,
  { data: isi, meta: { ...meta, kecukupan } },
]
const sebulan = (items: unknown[], terpotong = false) =>
  data({ items, terpotong, momen: [], target: null }, items.length ? 'cukup' : 'kosong')
const gagal: Jawaban = [500, { kode: 'x', pesan: 'Server sibuk.' }]

const item = (id: number, judul: string, isi: object = {}) => ({
  id: u(id),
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
const FEBRUARI = 'GET /kalender/bulan?bulan=2027-02'
const MARET = 'GET /kalender/bulan?bulan=2027-03'

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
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
    [FEBRUARI]: sebulan([]),
    [MARET]: sebulan([]),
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
const strip = (id: number) => `[data-item="${u(id)}"]`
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

const hari = (iso: string) => `.hari:has([data-tanggal="${iso}"])`
const dialog = 'dialog h2'

describe('jadwal mingguan', () => {
  it('membuka minggu yang memuat hari ini menurut zona pengguna', async () => {
    server()
    const { halaman } = await buka()

    expect(halaman.get(judulPapan).text()).toBe('28 Desember 2026 sampai 3 Januari 2027')
    expect(halaman.findAll('[data-tanggal]')).toHaveLength(7)
    expect(halaman.get('[aria-current="date"]').attributes('data-tanggal')).toBe('2026-12-31')
    const isi = halaman.get(strip(4)).text()
    expect(isi).toContain('Episode sambal')
    expect(isi).toContain('dijadwalkan')
    expect(halaman.get('#judul-bulan').text()).toBe('Januari 2027')
  })

  it('menaruh tahap di tanggalnya dan menandai yang lewat tenggat', async () => {
    server({
      [DESEMBER]: sebulan([]),
      [JANUARI]: sebulan([
        item(5, 'Servis AC', {
          jadwal_pada: '2027-01-02',
          tahap: [
            tahap('riset', '2026-12-28', '2026-12-28T03:00:00+00:00'),
            tahap('edit', '2026-12-30'),
          ],
        }),
      ]),
    })
    const { halaman } = await buka()

    expect(halaman.get(`${hari('2026-12-28')} .keping`).classes()).toContain('ok')
    const telat = halaman.get(`${hari('2026-12-30')} .keping`)
    expect(telat.classes()).toContain('telat')
    expect(telat.text()).toContain('Edit: Servis AC')
    expect(telat.text()).toContain('telat 1 hari')
    expect(halaman.get(`${hari('2027-01-02')} .keping`).classes()).toContain('terbit')
  })

  it('menampilkan pesan gagal simpan di dalam dialog, lalu hilang saat ditutup', async () => {
    server({
      'POST /kalender': [422, { kode: 'validasi', pesan: 'Judul wajib diisi.' }],
    })
    const { halaman, klik } = await buka()

    await klik('[data-aksi="baru"]')
    await halaman.get('[name="judul"]').setValue('Baru')
    await halaman.get('form').trigger('submit')
    await flushPromises()
    expect(halaman.get('dialog [role="alert"]').text()).toBe('Judul wajib diisi.')
    expect(halaman.findAll('[role="alert"]')).toHaveLength(1)

    await klik('[data-aksi="batal-ubah"]')
    expect(halaman.find('dialog').exists()).toBe(false)
    expect(halaman.find('[role="alert"]').exists()).toBe(false)
  })

  it('meletakkan item di tanggal terbit bila ada', async () => {
    server({
      [DESEMBER]: sebulan([item(5, 'Sudah', { status: 'terbit', terbit_pada: '2026-12-28' })]),
    })
    const { halaman } = await buka()

    expect(halaman.find(`${hari('2026-12-28')} ${strip(5)}`).exists()).toBe(true)
  })

  it('menggeser seminggu, lalu kembali ke minggu ini', async () => {
    server()
    const { halaman, klik } = await buka()

    await klik('[data-aksi="maju"]')
    await klik('[data-aksi="maju"]')
    expect(halaman.get(judulPapan).text()).toBe('11 sampai 17 Januari 2027')
    expect(halaman.text()).toContain('Minggu ini kosong.')

    await klik('[data-aksi="kini"]')
    expect(halaman.get(judulPapan).text()).toBe('28 Desember 2026 sampai 3 Januari 2027')
  })

  it('memindah minggu dari kalender bulan', async () => {
    server()
    const { halaman, klik } = await buka()

    await klik('[data-bulan-tanggal="2027-01-13"]')
    expect(halaman.get(judulPapan).text()).toBe('11 sampai 17 Januari 2027')
    expect(document.activeElement).toBe(halaman.get(judulPapan).element)

    await klik('[data-aksi="bulan-maju"]')
    expect(halaman.get('#judul-bulan').text()).toBe('Februari 2027')
    await klik('[data-aksi="bulan-mundur"]')
    expect(halaman.get('#judul-bulan').text()).toBe('Januari 2027')
  })

  it('membuka halaman episode dari keping, dan dialog dari sana atau tanggal', async () => {
    server({
      [`GET /kalender/${u(4)}`]: data(item(4, 'Episode sambal')),
      [`GET /kalender/${u(4)}/tahap`]: data({ items: [] }),
    })
    const { halaman, klik, nilai } = await buka()
    await klik(strip(4))
    expect(halaman.get('#judul-episode').text()).toBe('Episode sambal')
    await klik('header nav a[href="/episode"]')
    await klik('header nav a[href="/kalender"]')

    await klik(tanggal('2027-01-02'))
    expect(halaman.get(dialog).text()).toBe('Episode baru')
    expect(nilai('judul')).toBe('')
    expect(nilai('jadwal_pada')).toBe('2027-01-02')
    expect(document.activeElement).toBe(halaman.get('[name="judul"]').element)
  })

  it('mengubah dari halaman episode', async () => {
    server({
      [`GET /kalender/${u(4)}`]: data(item(4, 'Episode sambal')),
      [`GET /kalender/${u(4)}/tahap`]: data({ items: [] }),
    })
    const { halaman, klik, nilai } = await buka()
    await klik(strip(4))
    expect(halaman.get('#judul-episode').text()).toBe('Episode sambal')

    await klik('[data-aksi="ubah-jadwal"]')
    expect(halaman.get(dialog).text()).toBe('Ubah episode')
    expect(nilai('judul')).toBe('Episode sambal')
  })

  it('mengisi Dijadwalkan untuk hari ini dan mendatang, Ide untuk tanggal lampau', async () => {
    server()
    const { klik, nilai } = await buka()

    for (const [pemilih, status] of [
      ['[data-aksi="baru"]', 'ide'],
      [tanggal('2026-12-31'), 'dijadwalkan'],
      [tanggal('2026-12-30'), 'ide'],
      [tanggal('2027-01-01'), 'dijadwalkan'],
    ] as const) {
      await klik(pemilih)
      expect(nilai('status')).toBe(status)
      await klik('[data-aksi="batal-ubah"]')
    }
  })

  it('menaruh episode tanpa jadwal di Potongan lepas dan bisa diberi tanggal', async () => {
    server({
      'GET /kalender?halaman=1': data({
        items: [item(9, 'Tukang cukur', { jadwal_pada: null, status: 'ide' })],
        halaman: 1,
        total_halaman: 1,
        total: 1,
      }),
    })
    const { halaman, klik, nilai } = await buka()

    expect(halaman.get('[data-aksi="belum-berjadwal"]').text()).toBe('Tukang cukur')
    expect(halaman.findAll(`a[href="/episode/${u(9)}"]`)).toHaveLength(1)
    expect(halaman.findAll('[data-aksi="terbit"]')).toHaveLength(1)

    await klik('[data-aksi="beri-tanggal"]')
    expect(nilai('status')).toBe('dijadwalkan')
    expect(halaman.get('[name="jadwal_pada"]').attributes('required')).toBeDefined()
    expect(document.activeElement).toBe(halaman.get('[name="jadwal_pada"]').element)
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
    const { tahan } = server()
    let lepas = () => {}
    tahan.set(DESEMBER, new Promise<void>((r) => (lepas = r)))
    const { halaman, klik } = await buka()
    expect(halaman.text()).toContain('Memuat jadwal...')

    for (let i = 0; i < 6; i++) await klik('[data-aksi="maju"]')
    lepas()
    await flushPromises()

    expect(halaman.get(judulPapan).text()).toBe('8 sampai 14 Februari 2027')
    expect(useKalenderStore().papan.isi?.data.items).toEqual([])
  })

  it('menyegarkan papan dan daftar sesudah tambah, ubah, dan hapus', async () => {
    const { minta } = server({
      'POST /kalender': [201, { data: item(6, 'Baru'), meta }],
      [`PATCH /kalender/${u(4)}`]: data(item(4, 'Episode sambal')),
      [`DELETE /kalender/${u(4)}`]: [204],
    })
    const { halaman } = await buka()
    const toko = useKalenderStore()

    for (const aksi of [
      () => toko.buat(item(6, 'Baru') as never),
      () => toko.ubah(u(4), { judul: 'Ganti' }),
      () => toko.hapus(u(4)),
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
      id: u(id),
      jenis: 'jadwal_dekat',
      data: { kalender_item_id: u(4), judul: 'Sambal', jadwal_pada: '2027-01-03', sisa_hari },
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
    expect(halaman.get('main li a').attributes('href')).toBe(`/episode/${u(4)}`)
  })
})
