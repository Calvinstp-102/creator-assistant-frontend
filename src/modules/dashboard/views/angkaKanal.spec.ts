import { modulSaya, u } from '../../../uji'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../../../global/app.vue'
import { buatRouter } from '../../../global/routes'

const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
// Zona di barat UTC: tanggal data tidak boleh mundur sehari.
const orang = {
  id: u(1),
  nama: 'Ani',
  email: 'ani@example.com',
  zona_waktu: 'America/Los_Angeles',
  perlu_setuju: false,
  versi_ketentuan: 1,
}
const aktif = {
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
  agregat: { views: 12345, menit_ditonton: 90, sub_masuk: 41, sub_keluar: 3 },
  sub_total: { nilai: 1500, tanggal: '2026-12-30' },
  harian: [
    { tanggal: '2026-12-26', views: 10, menit_ditonton: 20, sub_masuk: 2, sub_keluar: 1 },
    { tanggal: '2026-12-28', views: 30, menit_ditonton: null, sub_masuk: 0, sub_keluar: null },
  ],
}
const video = {
  halaman: 1,
  total_halaman: 2,
  total: 26,
  items: [
    {
      id: u(1),
      judul: 'Sambal bawang',
      thumbnail: 'https://i.ytimg.com/vi/a/mqdefault.jpg',
      tautan: 'https://www.youtube.com/watch?v=a',
      terbit_pada: '2026-12-20T03:00:00+00:00',
      durasi: 3725,
      views: 200,
      menit_ditonton: 120,
      sub_masuk: 0,
    },
    {
      id: u(2),
      judul: null,
      thumbnail: null,
      tautan: 'https://www.youtube.com/watch?v=b',
      terbit_pada: null,
      durasi: null,
      views: null,
      menit_ditonton: null,
      sub_masuk: null,
    },
  ],
}

type Jawaban = [number, object?]

const data = (isi: unknown): Jawaban => [200, { data: isi, meta }]
const angkaData = (isi: unknown, kecukupan = 'cukup', sampai: string | null = '2026-12-28') =>
  [200, { data: isi, meta: { data_sampai: sampai, kecukupan } }] as Jawaban
const gagal: Jawaban = [500, { kode: 'x', pesan: 'Server sibuk.' }]

const R = `GET /kanal/${u(7)}/ringkasan?periode=28`
const V = `GET /kanal/${u(7)}/video?periode=28&urut=views&halaman=1`

const bulanKosong = data({ items: [], terpotong: false, momen: [], target: null })

/** Jawaban per "METODE /alamat", boleh diubah selagi uji berjalan. */
function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
    'GET /kalender/tertunggak': data({ items: [], terpotong: false }),
    'GET /kanal': data([aktif]),
    'GET /susunan-widget': data({ isi: null }),
    [R]: angkaData(ringkasan),
    [V]: angkaData(video),
    'GET /kalender/bulan?bulan=2026-12': bulanKosong,
    'GET /kalender/bulan?bulan=2027-01': bulanKosong,
    ...lain,
  }
  const tiruan = vi.fn<typeof fetch>(async (alamat, pilihan) => {
    const [status, isi] = rute[`${pilihan?.method} ${String(alamat).replace('/api', '')}`] ?? gagal
    return new Response(JSON.stringify(isi), { status })
  })
  vi.stubGlobal('fetch', tiruan)
  return { rute, tiruan }
}

async function buka(alamat = '/angka') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { halaman, router }
}

type Halaman = Awaited<ReturnType<typeof buka>>['halaman']

const angkaUtama = (halaman: Halaman) =>
  Object.fromEntries(
    halaman.findAll('dl > div').map((d) => [d.get('dt').text(), d.get('dd').text()]),
  )

describe('angka di Beranda dan Angka', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00Z') })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('menampilkan angka sumber apa adanya, tanpa subscriber bersih', async () => {
    server()
    const { halaman, router } = await buka('/')

    expect(angkaUtama(halaman)).toEqual({
      Penayangan: '12.345',
      'Waktu tonton': '1 j 30 m',
      'Subscriber didapat': '41',
      'Subscriber hilang': '3',
      'Total subscriber': '1.500',
    })
    expect(halaman.text()).toContain('28 hari, data sampai tanggal 28 Desember 2026.')
    expect(halaman.text()).toMatch(/Total subscriber diambil\s+30 Desember 2026\./)
    expect(halaman.text()).not.toContain('38')

    await router.push('/angka')
    await flushPromises()
    expect(halaman.text()).toContain('28 hari, data sampai tanggal 28 Desember 2026.')
    expect(halaman.text()).toContain('Angka 28 hari, data sampai tanggal 28 Desember 2026.')
    expect(halaman.text()).not.toContain('38')
  })

  it('menampilkan "-" untuk angka yang kosong, bukan 0', async () => {
    const agregat = { views: null, menit_ditonton: null, sub_masuk: 0, sub_keluar: null }
    server({ [R]: angkaData({ ...ringkasan, agregat }) })
    const { halaman, router } = await buka('/')

    expect(angkaUtama(halaman)).toEqual({
      Penayangan: '-',
      'Waktu tonton': '-',
      'Subscriber didapat': '0',
      'Subscriber hilang': '-',
      'Total subscriber': '1.500',
    })
    await router.push('/angka')
    await flushPromises()
    const kosong = halaman.findAll('.gulir tbody tr')[1]!
    expect(kosong.findAll('th, td').map((s) => s.text())).toEqual(['-', '-', '-', '-', '-', '-'])
  })

  it('menampilkan gambar mini di tabel video, kotak kosong bila tidak ada', async () => {
    server()
    const { halaman } = await buka()
    const [ada, tiada] = halaman.findAll('.gulir tbody th')

    expect(ada!.get('a').attributes('href')).toBe('https://www.youtube.com/watch?v=a')
    expect(ada!.get('img').attributes('src')).toBe('https://i.ytimg.com/vi/a/mqdefault.jpg')
    expect(ada!.text()).toBe('Sambal bawang')
    expect(tiada!.find('a').exists()).toBe(true)
    expect(tiada!.find('img').exists()).toBe(false)
  })

  it('menandai hari tanpa data "-", tanpa batang', async () => {
    server()
    const { halaman } = await buka()
    const grafik = halaman.findAll('figure')[0]!
    const baris = grafik.findAll('tbody tr').map((b) => b.text())

    expect(baris).toHaveLength(28)
    expect(baris.slice(-3)).toEqual(['26 Des 202610', '27 Des 2026-', '28 Des 202630'])
    expect(grafik.findAll('rect')).toHaveLength(2)
    expect(grafik.findAll('text.nihil')).toHaveLength(26)
  })

  it('membaca angka grafik lewat papan ketik', async () => {
    server()
    const { halaman } = await buka()
    const grafik = halaman.findAll('figure')[0]!

    await grafik.get('svg').trigger('focus')
    expect(grafik.get('[aria-live]').text()).toBe('28 Desember 2026: 30')
    await grafik.get('svg').trigger('keydown', { key: 'ArrowLeft' })
    expect(grafik.get('[aria-live]').text()).toBe('27 Desember 2026: -')
  })

  it('menggambar waktu tonton di grafiknya sendiri', async () => {
    server()
    const { halaman } = await buka()

    const grafik = halaman.findAll('figure')[1]!

    expect(grafik.get('figcaption').text()).toBe('Waktu tonton per hari (menit)')
    expect(grafik.findAll('rect')).toHaveLength(1)
    await grafik.get('svg').trigger('focus')
    await grafik.get('svg').trigger('keydown', { key: 'Home' })
    expect(grafik.findAll('tbody tr').at(-3)!.text()).toBe('26 Des 202620 menit (0,3 jam)')
  })

  it('menggambar subscriber didapat, dan yang hilang dibaca serta masuk tabel', async () => {
    server()
    const { halaman } = await buka()
    const grafik = halaman.get('[data-kartu="subhari"] figure')

    expect(grafik.get('figcaption').text()).toBe('Subscriber didapat per hari')
    expect(grafik.findAll('rect')).toHaveLength(2)
    expect(
      grafik
        .findAll('tbody tr')
        .at(-3)!
        .findAll('td')
        .map((s) => s.text()),
    ).toEqual(['2', '1'])
    await grafik.get('svg').trigger('focus')
    expect(grafik.get('[aria-live]').text()).toBe('28 Desember 2026: 0. Subscriber hilang: -')
  })

  it('menandai hari terbit dari video menurut tanggal terbit', async () => {
    const terbit = [{ ...video.items[0], terbit_pada: '2026-12-26T20:00:00+00:00' }]
    server({
      [`GET /kanal/${u(7)}/video?periode=28&urut=terbit_pada&halaman=1`]: angkaData({
        ...video,
        items: terbit,
      }),
    })
    const { halaman } = await buka()

    expect(halaman.get('.bendera').text()).toContain('Sambal bawang')
    expect(halaman.text()).toContain('Batang bernomor')
    expect(halaman.findAll('figure')[0]!.findAll('rect.rilis')).toHaveLength(1)
  })

  it('tidak menjelaskan batang bernomor bila tidak ada hari terbit', async () => {
    server()
    const { halaman } = await buka()

    expect(halaman.text()).not.toContain('Batang bernomor')
    expect(halaman.text()).toContain('YouTube tidak memberi angka')
  })

  it('menampilkan keadaan memuat', async () => {
    server()
    const asli = globalThis.fetch
    vi.stubGlobal('fetch', ((alamat, pilihan) =>
      /ringkasan|video/.test(String(alamat))
        ? new Promise<Response>(() => {})
        : asli(alamat, pilihan)) satisfies typeof fetch)
    const { halaman } = await buka()

    expect(halaman.text()).toContain('Memuat ringkasan...')
    expect(halaman.text()).toContain('Memuat video...')
  })

  it('menampilkan gagal per bagian dan bisa mencoba lagi', async () => {
    const { rute } = server({ [R]: gagal, [V]: gagal })
    const { halaman } = await buka()

    expect(halaman.findAll('[role="alert"]').map((a) => a.text())).toEqual([
      'Server sibuk.',
      'Server sibuk.',
    ])

    rute[R] = angkaData(ringkasan)
    rute[V] = angkaData(video)
    await halaman.get('[data-aksi="ulang-ringkasan"]').trigger('click')
    await halaman.get('[data-aksi="ulang-video"]').trigger('click')
    await flushPromises()

    expect(halaman.find('[role="alert"]').exists()).toBe(false)
    expect(halaman.text()).toContain('Sambal bawang')
  })

  it('menampilkan gagal bila daftar kanal tidak terambil', async () => {
    server({ 'GET /kanal': gagal })
    const { halaman } = await buka()

    expect(halaman.get('[role="alert"]').text()).toBe('Server sibuk.')
    expect(halaman.text()).toContain('Coba lagi')
  })

  it('menampilkan keadaan kosong', async () => {
    server({
      'GET /kanal': data([{ ...aktif, data_sampai: null, direkam_pada: null }]),
      [R]: angkaData(
        { ...ringkasan, sampai_tanggal: null, agregat: null, sub_total: null, harian: [] },
        'kosong',
        null,
      ),
      [V]: angkaData({ halaman: 1, total_halaman: 0, total: 0, items: [] }, 'kosong', null),
    })
    const { halaman, router } = await buka()

    expect(halaman.text()).toContain('Angka kanal belum pernah direkam.')
    expect(halaman.text()).toContain('Belum ada video.')
    expect(halaman.text()).toContain('Belum ada tanggal data.')
    expect(halaman.find('figure').exists()).toBe(false)

    await router.push('/')
    await flushPromises()
    expect(halaman.text()).toContain('Angka kanal belum pernah direkam.')
    expect(halaman.find('dl').exists()).toBe(false)
  })

  it('menandai data tipis', async () => {
    server({ [R]: angkaData(ringkasan, 'tipis') })
    const { halaman } = await buka()

    expect(halaman.get('[role="note"]').text()).toContain('Data masih tipis')
  })

  it('tetap memberi tahu angka video yang gagal', async () => {
    server({ 'GET /kanal': data([{ ...aktif, video_gagal: 'kuota_google' }]) })
    const { halaman } = await buka()

    expect(halaman.text()).toContain('Sebagian data per video gagal diambil pada rekaman terakhir.')
  })

  it('menjelaskan arti "-" di bawah tabel video', async () => {
    server()
    const { halaman } = await buka()

    expect(halaman.text()).toContain('"-" berarti tidak ada angka dari YouTube')
  })

  it('melabeli tabel video dengan periode jawaban yang tampil, bukan yang sedang dimuat', async () => {
    server()
    const { halaman } = await buka()
    vi.stubGlobal('fetch', (() => new Promise<Response>(() => {})) satisfies typeof fetch)

    await halaman.get('[data-periode="7"]').trigger('click')
    await flushPromises()

    expect(halaman.text()).toContain('Memuat video...')
    expect(halaman.text()).toContain('Angka 28 hari, data sampai')
  })

  it('meminta ulang menurut periode, urutan, dan halaman', async () => {
    const { rute, tiruan } = server()
    rute[`GET /kanal/${u(7)}/ringkasan?periode=7`] = angkaData({ ...ringkasan, periode: 7 })
    for (const sisa of ['views&halaman=1', 'views&halaman=2', 'sub_masuk&halaman=1']) {
      rute[`GET /kanal/${u(7)}/video?periode=7&urut=${sisa}`] = angkaData({
        ...video,
        halaman: Number(sisa.at(-1)),
      })
    }
    const { halaman } = await buka()
    const terakhir = () => String(tiruan.mock.calls.at(-1)?.[0])

    await halaman.get('[data-periode="7"]').trigger('click')
    await flushPromises()
    expect(halaman.text()).toContain('7 hari, data sampai')

    await halaman.get('[data-aksi="berikutnya"]').trigger('click')
    await flushPromises()
    expect(terakhir()).toBe(`/api/kanal/${u(7)}/video?periode=7&urut=views&halaman=2`)
    expect(halaman.text()).toContain('Halaman 2 dari 2')

    await halaman.get('select[name="urut"]').setValue('sub_masuk')
    await flushPromises()
    expect(terakhir()).toBe(`/api/kanal/${u(7)}/video?periode=7&urut=sub_masuk&halaman=1`)
  })

  it('membuang jawaban periode lama yang datang belakangan', async () => {
    server({
      [`GET /kanal/${u(7)}/ringkasan?periode=90`]: angkaData({ ...ringkasan, periode: 90 }),
    })
    const asli = globalThis.fetch
    let lepas = () => {}
    vi.stubGlobal('fetch', (async (alamat, pilihan) => {
      if (String(alamat).endsWith('ringkasan?periode=7')) {
        await new Promise<void>((selesai) => (lepas = selesai))
        return new Response(JSON.stringify(angkaData({ ...ringkasan, periode: 7 })[1]))
      }
      return asli(alamat, pilihan)
    }) satisfies typeof fetch)
    const { halaman } = await buka()

    await halaman.get('[data-periode="7"]').trigger('click')
    await halaman.get('[data-periode="90"]').trigger('click')
    await flushPromises()
    lepas()
    await flushPromises()

    expect(halaman.text()).toContain('90 hari, data sampai')
  })
})
