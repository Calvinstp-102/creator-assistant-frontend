import { modulSaya, u } from './'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { useKalenderStore } from '../modules/rencana/stores/kalender'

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
const data = (isi: unknown): Jawaban => [200, { data: isi, meta }]
const item = (id: number, judul: string, isi: object = {}) => ({
  id: u(id),
  judul,
  jadwal_pada: '2027-01-02',
  status: 'dijadwalkan',
  terbit_pada: null,
  video_id: null,
  tahap: [],
  ...isi,
})
const halamanDari = (items: unknown[], halaman = 1, total_halaman = 1) =>
  data({ items, halaman, total_halaman, total: items.length })
const bulan = (items: unknown[] = []) => data({ items, terpotong: false, momen: [], target: null })
const lama = item(30, 'Episode lama', {
  jadwal_pada: '2026-11-20',
  tahap: [{ tahap: 'edit', tenggat: '2026-11-18', selesai_pada: null }],
})

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
    'GET /notifikasi?halaman=1': data({
      items: [],
      halaman: 1,
      total_halaman: 1,
      total: 0,
      belum_dibaca: 0,
    }),
    'GET /kanal': data([]),
    'GET /kalender?halaman=1': halamanDari([item(4, 'Episode sambal')]),
    'GET /kalender/bulan?bulan=2026-12': bulan(),
    'GET /kalender/bulan?bulan=2027-01': bulan([item(4, 'Episode sambal')]),
    'GET /kalender/bulan?bulan=2026-11': bulan(),
    'GET /kalender/bulan?bulan=2027-02': bulan(),
    'GET /kalender/tertunggak': data({ items: [], terpotong: false }),
    [`GET /kalender/${u(4)}`]: data(item(4, 'Episode sambal')),
    [`GET /kalender/${u(30)}`]: data(lama),
    [`GET /kalender/${u(4)}/tahap`]: data({ items: [] }),
    ...lain,
  }
  const kiriman: Record<string, unknown> = {}
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    if (kunci === 'GET /csrf') return new Response(null, { status: 204 })
    if (typeof pilihan?.body === 'string') kiriman[kunci] = JSON.parse(pilihan.body)
    const [status, isi] = rute[kunci] ?? [500, { kode: 'x', pesan: 'Server sibuk.' }]
    return new Response(status === 204 ? null : JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  return { rute, kiriman }
}

async function buka(alamat: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  const klik = async (pemilih: string) => {
    await halaman.get(pemilih).trigger('click')
    await flushPromises()
  }
  const kirim = async (pemilih: string) => {
    await halaman.get(pemilih).trigger('submit')
    await flushPromises()
  }
  const nilai = (nama: string) =>
    (halaman.get(`[name="${nama}"]`).element as HTMLInputElement).value
  return { halaman, router, klik, kirim, nilai }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T03:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('form ubah mengikuti perubahan dari luar form', () => {
  const terbit = item(4, 'Episode sambal', { status: 'terbit', terbit_pada: '2026-12-30' })

  it('Simpan sesudah Tandai terbit di halaman episode tidak membatalkan terbit', async () => {
    const { kiriman } = server({ [`PATCH /kalender/${u(4)}`]: data(terbit) })
    const { klik, kirim, nilai } = await buka(`/episode/${u(4)}`)
    await klik('[data-aksi="ubah-jadwal"]')
    expect(nilai('status')).toBe('dijadwalkan')

    await klik('[data-aksi="panel-terbit"]')
    expect(nilai('status')).toBe('terbit')
    expect(nilai('terbit_pada')).toBe('2026-12-30')

    await kirim('form.isian')
    expect(kiriman[`PATCH /kalender/${u(4)}`]).toMatchObject({
      status: 'terbit',
      terbit_pada: '2026-12-30',
    })
  })

  it('mempertahankan ketikan judul yang belum disimpan', async () => {
    server({ [`PATCH /kalender/${u(4)}`]: data(terbit) })
    const { halaman, klik, nilai } = await buka('/kalender')
    await klik('[data-aksi="ubah"]')
    await halaman.get('[name="judul"]').setValue('Ketikan saya')

    await klik('[data-aksi="terbit"]')
    expect(nilai('judul')).toBe('Ketikan saya')
    expect(nilai('status')).toBe('terbit')
  })
})

describe('tunggakan bulan lalu', () => {
  const rute = { 'GET /kalender/tertunggak': data({ items: [lama], terpotong: false }) }

  it('muncul di Hari ini, dan kotak pitanya membuka episodenya', async () => {
    server({ ...rute, 'GET /kanal': [500, { kode: 'x', pesan: 'Kanal gagal.' }] })
    const { halaman } = await buka('/')

    const tagihan = halaman.get('[data-bagian="tagihan"]').text().replace(/\s+/g, ' ')
    expect(tagihan).toContain('Tenggat editnya Rabu, 18 November.')
    expect(halaman.findAll('.lajur .kotak').map((s) => s.attributes('href'))).toContain(
      `/episode/${u(30)}`,
    )
  })

  it('muncul di papan yang memuat hari ini, tidak di papan lain', async () => {
    server(rute)
    const { halaman, klik } = await buka('/kalender')
    expect(halaman.find(`[data-item="${u(30)}"]`).exists()).toBe(true)

    for (let i = 0; i < 3; i++) await klik('[data-aksi="mundur"]')
    expect(halaman.find(`[data-item="${u(30)}"]`).exists()).toBe(false)
  })

  it('mengalihkan alamat lama ?episode= ke halaman episode', async () => {
    server({
      ...rute,
      'GET /kalender?halaman=1': halamanDari([lama]),
      [`GET /kalender/${u(30)}/tahap`]: data({ items: [] }),
    })
    const { halaman, router } = await buka(`/kalender?episode=${u(30)}`)
    expect(router.currentRoute.value.path).toBe(`/episode/${u(30)}`)

    expect(halaman.get('#judul-episode').text()).toContain('Episode lama')
    expect(halaman.find('dialog').exists()).toBe(false)
  })

  it('memberi tahu bila gagal dimuat', async () => {
    server({
      'GET /kalender/tertunggak': [500, { kode: 'x', pesan: 'Server sibuk.' }],
      'GET /kanal': [500, { kode: 'x', pesan: 'Kanal gagal.' }],
    })
    const { halaman } = await buka('/')

    expect(halaman.text()).toContain('Episode yang lewat tenggat gagal dimuat.')
    expect(halaman.text()).not.toContain('Tidak ada tenggat yang lewat')
  })
})

it('Belum berjadwal tetap ada di halaman 2', async () => {
  const kosong = item(9, 'Tukang cukur', { jadwal_pada: null, status: 'ide' })
  server({
    'GET /kalender?halaman=1': halamanDari([kosong], 1, 2),
    'GET /kalender?halaman=2': halamanDari([item(4, 'Episode sambal')], 2, 2),
  })
  const { halaman } = await buka('/kalender')

  await useKalenderStore().keHalaman(2)
  await flushPromises()
  expect(halaman.get('[data-aksi="belum-berjadwal"]').text()).toBe('Tukang cukur')
})

it('tabel bukti chat memakai istilah dasbor dan tanggal Indonesia', async () => {
  const tabel = {
    judul: 'Video, 28 hari sampai 2026-11-21',
    kolom: ['Judul', 'Terbit', 'views', 'menit_ditonton', 'sub_masuk'],
    baris: [['Sambal', '2026-11-21', 1200, 90, null]],
  }
  server({
    'GET /percakapan?halaman=1': halamanDari([
      { id: u(1), judul: 'Soal', diperbarui_pada: meta.data_sampai },
    ]),
    'GET /kuota': data({
      harian: { terpakai: 1, batas: 30 },
      bulanan: { terpakai: 1, batas: 200 },
      tersedia: true,
    }),
    [`GET /percakapan/${u(1)}/pesan`]: data({
      items: [
        {
          id: u(2),
          peran: 'asisten',
          isi: 'Ditolak.',
          ditolak: true,
          data_mentah: [tabel],
          dibuat_pada: meta.data_sampai,
        },
      ],
    }),
  })
  const { halaman, klik } = await buka('/chat')
  await klik('[data-aksi="buka"]')

  expect(halaman.get('caption').text()).toBe('Tabel 1. Video, 28 hari sampai 21 Nov 2026')
  expect(halaman.findAll('.bukti th').map((s) => s.text())).toEqual([
    'Judul',
    'Terbit',
    'Penayangan',
    'Waktu tonton (menit)',
    'Subscriber didapat',
  ])
  expect(halaman.findAll('.bukti td').map((s) => s.text())).toEqual([
    'Sambal',
    '21 Nov 2026',
    '1.200',
    '90',
    '-',
  ])
})

describe('ganti sandi', () => {
  const isi = async (ulang: string, jawaban: Jawaban = [204]) => {
    const { kiriman } = server({ 'PUT /sandi': jawaban })
    const { halaman, kirim } = await buka('/akun')
    await halaman.get('[name="sandi_lama"]').setValue('sandi-lama-123')
    await halaman.get('[name="sandi_baru"]').setValue('sandi-baru-123')
    await halaman.get('[name="sandi_ulang"]').setValue(ulang)
    await kirim('[data-form="sandi"]')
    return { halaman, kiriman }
  }

  it('mengirim sandi lama dan baru lalu mengosongkan isian', async () => {
    const { halaman, kiriman } = await isi('sandi-baru-123')

    expect(kiriman['PUT /sandi']).toEqual({
      sandi_lama: 'sandi-lama-123',
      sandi_baru: 'sandi-baru-123',
    })
    expect(halaman.text()).toContain('Sandi sudah diganti.')
    expect((halaman.get('[name="sandi_lama"]').element as HTMLInputElement).value).toBe('')
  })

  it('tidak mengirim bila ulangan berbeda', async () => {
    const { halaman, kiriman } = await isi('lain-sama-sekali')

    expect(kiriman).toEqual({})
    expect(halaman.get('[data-form="sandi"] [role="alert"]').text()).toBe(
      'Ulangan sandi baru tidak sama.',
    )
  })

  it('menampilkan galat server', async () => {
    const galat: Jawaban = [422, { kode: 'validasi_gagal', pesan: 'Sandi sekarang salah.' }]
    const { halaman } = await isi('sandi-baru-123', galat)

    expect(halaman.get('[data-form="sandi"] [role="alert"]').text()).toBe('Sandi sekarang salah.')
  })
})
