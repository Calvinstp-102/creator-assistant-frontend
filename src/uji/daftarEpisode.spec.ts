import { u } from './'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { MODUL } from '../modules'

const AWAL = { ...MODUL }
const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
const orang = {
  id: u(1),
  nama: 'Ani',
  email: 'ani@example.com',
  zona_waktu: 'Asia/Jakarta',
  perlu_setuju: false,
  versi_ketentuan: 1,
}

type Jawaban = [number, object?]
const data = (isi: unknown, kecukupan = 'cukup'): Jawaban => [
  200,
  { data: isi, meta: { ...meta, kecukupan } },
]
const gagal: Jawaban = [500, { kode: 'x', pesan: 'Server sibuk.' }]
const halamanDari = (items: unknown[], halaman = 1, total_halaman = 1) =>
  data({ items, halaman, total_halaman, total: items.length }, items.length ? 'cukup' : 'kosong')
const sebulan = (items: unknown[]) =>
  data({ items, terpotong: false, momen: [], target: null }, items.length ? 'cukup' : 'kosong')

/** Seperti di daftar server: tanpa tahap. */
const item = (id: number, judul: string, isi: object = {}) => ({
  id: u(id),
  judul,
  jadwal_pada: '2027-01-10',
  status: 'dijadwalkan',
  terbit_pada: null,
  video_id: null,
  ...isi,
})
const tahap = (nama: string, tenggat: string, selesai_pada: string | null = null) => ({
  tahap: nama,
  tenggat,
  selesai_pada,
})

const sambal = item(4, 'Episode sambal')
const soto = item(5, 'Episode soto', { jadwal_pada: '2027-01-05' })
const ide = item(6, 'Belum bertanggal', { jadwal_pada: null, status: 'ide' })
const rawon = item(7, 'Episode rawon', { status: 'terbit', terbit_pada: '2026-12-20' })
const pecel = item(8, 'Episode pecel', { status: 'terbit', terbit_pada: '2026-12-27' })
const batal = item(9, 'Episode batal', { status: 'batal' })

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /notifikasi?halaman=1': data(
      { items: [], halaman: 1, total_halaman: 1, total: 0, belum_dibaca: 0 },
      'kosong',
    ),
    'GET /kalender?halaman=1': halamanDari([ide, sambal, soto, rawon, pecel, batal]),
    'GET /kalender/tertunggak': data({
      items: [{ ...sambal, tahap: [tahap('edit', '2026-12-28')] }],
      terpotong: false,
    }),
    'GET /kalender/bulan?bulan=2026-12': sebulan([]),
    'GET /kalender/bulan?bulan=2027-01': sebulan([
      {
        ...soto,
        tahap: [tahap('riset', '2026-12-29', meta.data_sampai), tahap('rekam', '2027-01-02')],
      },
    ]),
    'GET /kalender/bulan?bulan=2027-02': sebulan([]),
    ...lain,
  }
  const minta: string[] = []
  const kiriman: Record<string, unknown> = {}
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    if (kunci === 'GET /csrf') return new Response(null, { status: 204 })
    minta.push(kunci)
    if (typeof pilihan?.body === 'string') kiriman[kunci] = JSON.parse(pilihan.body)
    const [status, isi] = rute[kunci] ?? gagal
    return new Response(JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  return { rute, minta, kiriman }
}

async function buka(alamat = '/episode') {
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
  const kelompok = (kunci: string) =>
    halaman.findAll(`[data-kelompok="${kunci}"] li`).map((b) => ({
      judul: b.get('b').text(),
      ket: b.get('p').text(),
      tanda: b.get('.tag').text().replace(/\s+/g, ' '),
      ke: b.get('a').attributes('href'),
      aksi: b.get('a').text(),
    }))
  return { halaman, router, klik, kelompok }
}

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T03:00:00Z') })
})
afterEach(() => {
  Object.assign(MODUL, AWAL)
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('daftar episode', () => {
  it('mengelompokkan menurut keadaan, yang terdekat dulu, dengan tahap dari kalender', async () => {
    server()
    const { kelompok } = await buka()

    expect(kelompok('dikerjakan')).toEqual([
      {
        judul: 'Episode soto',
        ket: 'Dijadwalkan 5 Januari 2027',
        tanda: '○ Rekam',
        ke: `/episode/${u(5)}`,
        aksi: 'Lanjutkan',
      },
      {
        judul: 'Episode sambal',
        ket: 'Dijadwalkan 10 Januari 2027',
        tanda: '▲ Edit telat 2 hari',
        ke: `/episode/${u(4)}`,
        aksi: 'Lanjutkan',
      },
      {
        judul: 'Belum bertanggal',
        ket: 'Belum ada tanggal',
        tanda: '○ Ide',
        ke: `/episode/${u(6)}`,
        aksi: 'Lanjutkan',
      },
    ])
    expect(kelompok('terbit').map((b) => [b.judul, b.ket, b.tanda, b.aksi])).toEqual([
      ['Episode pecel', 'Terbit 27 Desember 2026', '✓ Terbit', 'Lihat data'],
      ['Episode rawon', 'Terbit 20 Desember 2026', '✓ Terbit', 'Lihat data'],
    ])
    expect(kelompok('batal').map((b) => [b.judul, b.tanda])).toEqual([['Episode batal', '✕ Batal']])
  })

  it('tidak meminta data per episode', async () => {
    const { minta } = server()
    await buka()

    const kalender = minta.filter((m) => m.startsWith('GET /kalender'))
    expect(kalender.every((m) => /^GET \/kalender(\?|\/bulan\?|\/tertunggak$)/.test(m))).toBe(true)
    expect(new Set(kalender).size).toBe(kalender.length)
  })

  it('berpindah halaman lewat server', async () => {
    const { minta } = server({
      'GET /kalender?halaman=1': halamanDari([sambal], 1, 2),
      'GET /kalender?halaman=2': halamanDari([rawon], 2, 2),
    })
    const { klik, kelompok } = await buka()
    await klik('.daftar-episode [data-aksi="berikutnya"]')

    expect(minta).toContain('GET /kalender?halaman=2')
    expect(kelompok('dikerjakan')).toEqual([])
    expect(kelompok('terbit').map((b) => b.judul)).toEqual(['Episode rawon'])
  })

  it('membuat episode baru lalu menampilkannya', async () => {
    const baru = item(10, 'Nasi liwet', { jadwal_pada: null, status: 'ide' })
    const { rute, kiriman } = server({ 'POST /kalender': [201, { data: baru, meta }] })
    const { halaman, klik, kelompok } = await buka()

    await klik('[data-aksi="baru"]')
    expect(halaman.get('dialog h2').text()).toBe('Episode baru')
    await halaman.get('[name="judul"]').setValue('Nasi liwet')
    rute['GET /kalender?halaman=1'] = halamanDari([baru])
    await halaman.get('dialog form').trigger('submit')
    await flushPromises()

    expect(kiriman['POST /kalender']).toMatchObject({ judul: 'Nasi liwet', status: 'ide' })
    expect(halaman.find('dialog').exists()).toBe(false)
    expect(kelompok('dikerjakan').map((b) => b.judul)).toEqual(['Nasi liwet'])
  })

  it('menjelaskan kosong, dan gagal muat bisa dicoba lagi', async () => {
    const { rute } = server({ 'GET /kalender?halaman=1': gagal })
    const { halaman, klik } = await buka()
    expect(halaman.get('main').text()).toContain('Episode gagal dimuat')
    expect(halaman.get('main').text()).not.toContain('Belum ada episode')

    rute['GET /kalender?halaman=1'] = halamanDari([])
    await klik('main [data-aksi="ulang"]')
    expect(halaman.get('main').text()).toContain('Belum ada episode')
    expect(halaman.find('main [role="alert"]').exists()).toBe(false)
  })

  it('tahap gagal dimuat: daftar tetap tampil dengan statusnya', async () => {
    const { rute } = server({ 'GET /kalender/tertunggak': gagal })
    const tertunggak = data({
      items: [{ ...sambal, tahap: [tahap('edit', '2026-12-28')] }],
      terpotong: false,
    })
    const { halaman, klik, kelompok } = await buka()
    const tanda = () => kelompok('dikerjakan').find((b) => b.judul === 'Episode sambal')?.tanda
    expect(halaman.get('main [role="alert"]').text()).toContain('Tahap episode gagal dimuat.')
    expect(tanda()).toBe('○ Dijadwalkan')

    rute['GET /kalender/tertunggak'] = tertunggak
    await klik('[data-aksi="ulang-tahap"]')
    expect(halaman.find('main [role="alert"]').exists()).toBe(false)
    expect(tanda()).toBe('▲ Edit telat 2 hari')
  })
})

describe('bagian menu Episode', () => {
  it.each([
    ['/episode', 'Episode'],
    ['/ide', 'Ide tersimpan'],
    ['/kalender', 'Kalender'],
  ])('%s menandai %s, menunya tetap Episode', async (alamat, nama) => {
    server()
    const { halaman } = await buka(alamat)
    const tab = halaman.findAll('.tab-episode a')

    expect(tab.map((a) => [a.text(), a.attributes('href')])).toEqual([
      ['Episode', '/episode'],
      ['Ide tersimpan', '/ide'],
      ['Kalender', '/kalender'],
    ])
    expect(halaman.findAll('.tab-episode [aria-current="page"]').map((a) => a.text())).toEqual([
      nama,
    ])
    const menu = halaman.get('nav.atas a[aria-current="page"]')
    expect([menu.text(), menu.attributes('href')]).toEqual(['Episode', '/episode'])
  })

  it('modul Episode mati: menu membuka Kalender tanpa sub-tab', async () => {
    MODUL.episode = false
    server()
    const { halaman, router } = await buka('/episode')
    expect(router.currentRoute.value.path).not.toBe('/episode')
    await router.push('/kalender')
    await flushPromises()

    const menu = halaman.get('nav.atas a[aria-current="page"]')
    expect([menu.text(), menu.attributes('href')]).toEqual(['Episode', '/kalender'])
    expect(halaman.find('.tab-episode').exists()).toBe(false)
  })
})
