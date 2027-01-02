import { modulSaya, u } from './'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import AsalYoutube from '../global/components/AsalYoutube.vue'
import { buatRouter } from '../global/routes'

const meta = { data_sampai: '2026-12-28', kecukupan: 'cukup' }
type Jawaban = [number, object]
const data = (isi: unknown, kecukupan = 'cukup'): Jawaban => [
  200,
  { data: isi, meta: { ...meta, kecukupan } },
]
const berhalaman = (items: unknown[], lain: object = {}) =>
  data(
    { items, halaman: 1, total_halaman: 1, total: items.length, ...lain },
    items.length ? 'cukup' : 'kosong',
  )

const kanal = {
  id: u(7),
  judul: 'Dapur Ani',
  status: 'aktif',
  status_sebab: null,
  terputus_pada: null,
  dihapus_pada: null,
  data_sampai: '2026-12-28',
  direkam_pada: '2026-12-30T03:00:00+00:00',
  rekam_gagal: null,
  video_gagal: null,
}
const ringkasan = {
  periode: 28,
  sampai_tanggal: '2026-12-28',
  agregat: { views: 10, menit_ditonton: 20, sub_masuk: 1, sub_keluar: 0 },
  sub_total: null,
  harian: [],
}
const laporan = {
  id: u(1),
  kanal_id: u(7),
  minggu: '2026-12-14',
  sampai: '2026-12-20',
  minggu_ini: { views: 1, menit_ditonton: 1, sub_masuk: 0, sub_keluar: 0 },
  minggu_lalu: null,
  video_terbit: [],
  narasi: 'Satu video terbit.',
  narasi_dari_ai: true,
  terkirim_pada: null,
}
const episode = {
  id: u(4),
  judul: 'Episode sambal',
  jadwal_pada: '2026-12-20',
  status: 'terbit',
  terbit_pada: '2026-12-20T03:00:00+00:00',
  video_id: null,
  tahap: [],
}
const notifikasi = (jenis: string, isi: object) => ({
  id: u(1),
  jenis,
  data: isi,
  dibaca_pada: null,
  dibuat_pada: '2026-12-29T03:00:00+00:00',
})
const tabel = (judul: string) => ({ judul, kolom: ['Judul'], baris: [['A']] })
const pesan = (tabelBukti: unknown[] | null, ditolak = false, peran = 'asisten') =>
  data({
    items: [
      {
        id: u(12),
        peran,
        isi: 'Jawaban.',
        ditolak,
        data_mentah: tabelBukti,
        dibuat_pada: '2026-12-30T03:00:00+00:00',
      },
    ],
  })
const bulan = (target: object | null) => data({ items: [], terpotong: false, momen: [], target })
const target = {
  periode: 'minggu',
  jumlah: 1,
  terbit: 0,
  mulai: '2026-12-28',
  sampai: '2027-01-03',
}

async function buka(alamat: string, lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    '/saya': data({
      id: u(1),
      nama: 'Ani',
      email: 'ani@example.com',
      zona_waktu: 'Asia/Jakarta',
      perlu_setuju: false,
      versi_ketentuan: 1,
    }),
    '/modul': data(modulSaya()),
    '/kanal': data([kanal]),
    '/susunan-widget': data({ isi: null }),
    [`/kanal/${u(7)}/ringkasan?periode=28`]: data(ringkasan),
    [`/kanal/${u(7)}/video?periode=28&urut=views&halaman=1`]: berhalaman([]),
    '/kalender/tertunggak': data({ items: [], terpotong: false }),
    '/kalender/bulan?bulan=2026-12': bulan(null),
    '/kalender/bulan?bulan=2027-01': bulan(null),
    '/laporan?halaman=1': berhalaman([laporan]),
    '/notifikasi?halaman=1': berhalaman([], { belum_dibaca: 0 }),
    [`/kalender/${u(4)}`]: data(episode),
    [`/kalender/${u(4)}/tahap`]: data({ items: [] }),
    [`/kalender/${u(4)}/angka`]: data({ video: null, hari1: null, hari7: null }),
    '/percakapan?halaman=1': berhalaman([
      { id: u(1), judul: 'Soal', diperbarui_pada: meta.data_sampai },
    ]),
    [`/percakapan/${u(1)}/pesan`]: pesan(null),
    '/kuota': data({
      harian: { terpakai: 0, batas: 30 },
      bulanan: { terpakai: 0, batas: 200 },
      tersedia: true,
    }),
    ...lain,
  }
  vi.stubGlobal('fetch', (async (alamatApi) => {
    const [status, isi] = rute[String(alamatApi).replace('/api', '')] ?? [
      500,
      { kode: 'x', pesan: 'Server sibuk.' },
    ]
    return new Response(JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return halaman
}

const penanda = (halaman: Awaited<ReturnType<typeof buka>>) =>
  halaman.findAllComponents(AsalYoutube)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T03:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('penanda sumber YouTube', () => {
  it('bertaut ke YouTube di tab baru, dengan satu logo per tema', () => {
    const tanda = mount(AsalYoutube)
    const tautan = tanda.get('a')

    expect(tanda.text()).toBe('Data dari')
    expect(tautan.attributes()).toMatchObject({
      href: 'https://www.youtube.com',
      target: '_blank',
      rel: 'noopener',
    })
    expect(tautan.get('img.hanya-terang').attributes('src')).toContain('almostblack')
    expect(tautan.get('img.hanya-gelap').attributes('src')).toContain('fullcolor_white')
    expect(tautan.findAll('img').map((i) => i.attributes('alt'))).toEqual(['YouTube', 'YouTube'])
  })

  const kosong = { '/kanal': data([]) }
  const videoDipilih = data({
    video: { id: u(3), judul: 'Sambal', thumbnail: null, tautan: 'https://www.youtube.com' },
    hari1: null,
    hari7: null,
  })
  const tonggak = notifikasi('tonggak_subscriber', { jumlah: 1000 })

  it.each<[string, string, Record<string, Jawaban>, number]>([
    // Kepala, grafik penayangan, waktu tonton, subscriber, dan tabel video.
    ['Angka dengan data', '/angka', {}, 5],
    [
      'Angka tanpa data tetapi ada kanal',
      '/angka',
      { [`/kanal/${u(7)}/ringkasan?periode=28`]: data(ringkasan, 'kosong') },
      2,
    ],
    ['Angka tanpa kanal', '/kanal?tab=angka', kosong, 0],
    ['Laporan ada', '/kanal?tab=laporan', {}, 1],
    ['Laporan kosong', '/kanal?tab=laporan', { '/laporan?halaman=1': berhalaman([]) }, 0],
    ['Sambungan dengan kanal', '/kanal?tab=sambungan', {}, 1],
    ['Sambungan tanpa kanal', '/kanal?tab=sambungan', kosong, 0],
    // Kepala dan tiga kartu angka (total subscriber kosong di data uji).
    ['Beranda dengan kanal', '/', {}, 4],
    ['Beranda tanpa kanal', '/', kosong, 0],
    [
      'Sesudah terbit dengan video',
      `/episode/${u(4)}?tab=sesudah`,
      { [`/kalender/${u(4)}/angka`]: videoDipilih },
      1,
    ],
    ['Sesudah terbit tanpa video', `/episode/${u(4)}?tab=sesudah`, {}, 0],
    [
      'Notifikasi tonggak',
      '/notifikasi',
      { '/notifikasi?halaman=1': berhalaman([tonggak], { belum_dibaca: 1 }) },
      1,
    ],
    [
      'Notifikasi lain',
      '/notifikasi',
      {
        '/notifikasi?halaman=1': berhalaman(
          [notifikasi('laporan_siap', { minggu: '2026-12-14' })],
          {
            belum_dibaca: 1,
          },
        ),
      },
      0,
    ],
  ])('%s', async (_nama, alamat, rute, jumlah) => {
    const halaman = await buka(alamat, rute)

    expect(penanda(halaman)).toHaveLength(jumlah)
  })

  const kanalBukti = [tabel('Jadwal konten'), tabel('Kanal, 28 hari sampai 2026-12-28')]

  // [kasus, pesan, jumlah penanda, keterangan AI tampil]
  it.each<[string, Jawaban, number, boolean]>([
    ['jawaban lolos tanpa tabel', pesan(null), 1, true],
    ['pesan baku tanpa tabel', pesan(null, true), 0, false],
    ['pesan baku dengan tabel kanal', pesan(kanalBukti, true), 1, false],
    ['pesan baku hanya jadwal', pesan([tabel('Jadwal konten')], true), 0, false],
    ['hanya pertanyaan', pesan(null, false, 'pengguna'), 0, false],
  ])('Tanya, %s', async (_nama, isi, jumlah, keteranganAi) => {
    const halaman = await buka('/chat', { [`/percakapan/${u(1)}/pesan`]: isi })
    expect(penanda(halaman)).toHaveLength(0)
    expect(halaman.text()).not.toContain('disusun AI')

    await halaman.get('[data-aksi="buka"]').trigger('click')
    await flushPromises()

    expect(penanda(halaman)).toHaveLength(jumlah)
    expect(halaman.text().includes('Kalimat jawaban disusun AI')).toBe(keteranganAi)
  })

  it('menandai target dan narasi AI sebagai bukan dari YouTube', async () => {
    const hari = await buka('/', {
      '/kalender/bulan?bulan=2026-12': bulan(target),
      '/kalender/bulan?bulan=2027-01': bulan(target),
    })
    expect(hari.text()).toContain('Dihitung dari jadwalmu, bukan dari YouTube.')
    hari.unmount()

    const tanpaTarget = await buka('/')
    expect(tanpaTarget.text()).not.toContain('bukan dari YouTube')
    tanpaTarget.unmount()

    const arsip = await buka('/kanal?tab=laporan')
    expect(arsip.text()).toContain('Tulisan AI ini bukan dari YouTube.')
    arsip.unmount()

    const catatan = await buka('/kanal?tab=laporan', {
      '/laporan?halaman=1': berhalaman([{ ...laporan, narasi_dari_ai: false }]),
    })
    expect(catatan.text()).not.toContain('bukan dari YouTube')
  })
})
