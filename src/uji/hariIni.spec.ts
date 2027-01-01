import { modulSaya, u } from './'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { pilihTema } from '../global/tema'

const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
const orang = {
  id: u(1),
  nama: 'Ani Lestari',
  email: 'ani@example.com',
  zona_waktu: 'Asia/Jakarta',
  perlu_setuju: false,
  versi_ketentuan: 1,
}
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
  agregat: { views: 1284, menit_ditonton: 5772, sub_masuk: 23, sub_keluar: 3 },
  sub_total: { nilai: 212, tanggal: '2026-12-30' },
  harian: [],
}
const episode = {
  id: u(4),
  judul: 'Servis AC',
  jadwal_pada: '2027-01-02',
  status: 'dijadwalkan',
  terbit_pada: null,
  video_id: null,
  tahap: [
    { tahap: 'edit', tenggat: '2026-12-28', selesai_pada: null },
    { tahap: 'unggah', tenggat: '2026-12-30', selesai_pada: null },
  ],
}
const tahap = {
  items: [
    {
      tahap: 'edit',
      tenggat: '2026-12-28',
      selesai_pada: null,
      daftar_periksa: [
        { teks: 'Potong jeda', selesai: false },
        { teks: 'Warna', selesai: true },
      ],
    },
  ],
}

type Jawaban = [number, object?]
const data = (isi: unknown): Jawaban => [200, { data: isi, meta }]
const bulan = (items: unknown[]) =>
  data({
    items,
    terpotong: false,
    momen: [{ nama: 'Tahun Baru', tanggal: '2027-01-01', perkiraan: false }],
    target: {
      periode: 'minggu',
      jumlah: 1,
      terbit: 0,
      mulai: '2026-12-28',
      sampai: '2027-01-03',
    },
  })

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
    'GET /kanal': data([kanal]),
    [`GET /kanal/${u(7)}/ringkasan?periode=28`]: data(ringkasan),
    'GET /kalender/tertunggak': data({ items: [], terpotong: false }),
    'GET /kalender/bulan?bulan=2026-12': bulan([]),
    'GET /kalender/bulan?bulan=2027-01': bulan([episode]),
    [`GET /kalender/${u(4)}/tahap`]: data(tahap),
    ...lain,
  }
  const tiruan = vi.fn<typeof fetch>(async (alamat, pilihan) => {
    const [status, isi] = rute[`${pilihan?.method} ${String(alamat).replace('/api', '')}`] ?? [
      500,
      { kode: 'x', pesan: 'Server sibuk.' },
    ]
    return new Response(JSON.stringify(isi), { status })
  })
  vi.stubGlobal('fetch', tiruan)
  return { rute, tiruan }
}

async function buka(alamat = '/') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  const teks = () => halaman.text().replace(/\s+/g, ' ')
  return { halaman, router, teks }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T03:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  pilihTema('sistem')
})

describe('Hari ini', () => {
  it.each(['/dashboard', '/masuk'])('menjadi halaman utama dari %s', async (alamat) => {
    server()
    const { router } = await buka(alamat)

    expect(router.currentRoute.value.path).toBe('/')
  })

  it('menyebut yang telat, hari telatnya, dan tugas berikutnya', async () => {
    server()
    const { halaman, teks } = await buka()

    expect(halaman.get('[data-bagian="kalimat"]').text().replace(/\s+/g, ' ')).toBe(
      'Ani, editan “Servis AC” ketinggalan.',
    )
    expect(teks()).toContain('Telat 2 hari')
    expect(teks()).toContain('Tinggal 1 butir.')
    expect(teks()).toContain('1 butir lain sudah selesai')
    expect(teks()).toContain('Unggah: Servis AC')
    expect(teks()).toContain('⚑ Tahun Baru')
    expect(teks()).toContain('96 j 12 m')
    expect(teks()).not.toContain('%')
  })

  it('menyimpan centang butir ke tahapnya', async () => {
    const { tiruan } = server({ [`PATCH /kalender/${u(4)}/tahap/edit`]: data(tahap.items[0]) })
    document.cookie = 'XSRF-TOKEN=abc'
    const { halaman } = await buka()

    await halaman.get('[role="checkbox"]').trigger('click')
    await flushPromises()

    const kiriman = tiruan.mock.calls.find((c) => c[1]?.method === 'PATCH')
    expect(JSON.parse(String(kiriman?.[1]?.body))).toEqual({
      daftar_periksa: [
        { teks: 'Potong jeda', selesai: true },
        { teks: 'Warna', selesai: true },
      ],
    })
  })

  it('menampilkan tamu hanya bila kerangka punya nama tamu', async () => {
    const lain = { ...episode, id: u(5), judul: 'Wawancara', tahap: [episode.tahap[1]] }
    server({
      'GET /kalender/bulan?bulan=2027-01': bulan([episode, lain]),
      [`GET /kalender/${u(4)}/draf`]: data({
        kerangka: null,
        paket: null,
        batas: {
          judul: 1,
          deskripsi: 1,
          instagram: 1,
          tiktok: 1,
          threads: 1,
          x: 1,
          whatsapp: 1,
        },
        tersedia: true,
        kuota: { harian: { terpakai: 0, batas: 1 }, bulanan: { terpakai: 0, batas: 1 } },
      }),
    })
    const { teks } = await buka()

    expect(teks()).toContain('Kerangka belum dibuat.')
    expect(teks()).not.toContain('Tamu:')
  })

  it('bilang aman bila tidak ada yang lewat atau jatuh hari ini', async () => {
    const nanti = {
      ...episode,
      tahap: [{ tahap: 'edit', tenggat: '2027-01-01', selesai_pada: null }],
    }
    server({ 'GET /kalender/bulan?bulan=2027-01': bulan([nanti]) })
    const { halaman } = await buka()

    expect(halaman.get('[data-bagian="kalimat"]').text()).toContain('semuanya')
    expect(halaman.find('[role="checkbox"]').exists()).toBe(false)
  })

  it('tetap tampil tanpa kanal dan tanpa episode', async () => {
    server({ 'GET /kanal': data([]), 'GET /kalender/bulan?bulan=2027-01': bulan([]) })
    const { router, teks } = await buka()

    expect(router.currentRoute.value.path).toBe('/')
    expect(teks()).toContain('belum ada episode.')
    expect(teks()).toContain('Belum ada kanal yang tersambung.')
  })

  it('menampilkan gagal jadwal dan kanal dengan coba lagi', async () => {
    server({
      'GET /kanal': [500, { kode: 'x', pesan: 'Kanal gagal.' }],
      'GET /kalender/bulan?bulan=2027-01': [500, { kode: 'x', pesan: 'Jadwal gagal.' }],
    })
    const { halaman, teks } = await buka()

    expect(teks()).toContain('Jadwal gagal.')
    expect(teks()).toContain('Kanal gagal.')
    expect(halaman.find('[data-aksi="ulang-jadwal"]').exists()).toBe(true)
    expect(halaman.find('[data-bagian="kalimat"]').exists()).toBe(false)
  })

  it('memberi tahu kanal terputus', async () => {
    server({ 'GET /kanal': data([{ ...kanal, status: 'terputus', status_sebab: 'token_mati' }]) })
    const { teks } = await buka()

    expect(teks()).toContain('Kanal Dapur Ani terputus')
  })

  it('tidak mengirim apa pun sebelum tombol Tanya ditekan', async () => {
    const { tiruan } = server()
    const { halaman, router } = await buka()
    const terkirim = () => tiruan.mock.calls.filter((c) => c[1]?.method === 'POST')

    await halaman.get('#tanya').setValue('Video mana yang ramai?')
    expect(terkirim()).toHaveLength(0)

    document.cookie = 'XSRF-TOKEN=abc'
    await halaman.get('.tanya form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/chat')
    expect(terkirim().map((c) => c[0])).toContain('/api/percakapan')
  })

  it('tidak membuat percakapan kosong saat kuota habis', async () => {
    const habis = { terpakai: 1, batas: 1 }
    const { tiruan } = server({
      'GET /kuota': data({ harian: habis, bulanan: habis, tersedia: false }),
    })
    const { halaman, router } = await buka()

    await halaman.get('#tanya').setValue('Video mana yang ramai?')
    await halaman.get('.tanya form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/chat')
    expect(tiruan.mock.calls.filter((c) => c[1]?.method === 'POST')).toHaveLength(0)
    expect(halaman.get('textarea').element.value).toBe('Video mana yang ramai?')
  })

  it('melabeli tugas kedua yang sudah telat, dan menghitung sisa hari ini', async () => {
    const tugas = (id: number, tenggat: string) => ({
      ...episode,
      id: u(id),
      tahap: [{ tahap: 'edit', tenggat, selesai_pada: null }],
    })
    server({
      'GET /kalender/bulan?bulan=2027-01': bulan([
        tugas(4, '2026-12-27'),
        tugas(5, '2026-12-28'),
        tugas(6, '2026-12-30'),
        tugas(8, '2026-12-30'),
      ]),
    })
    const { teks } = await buka()

    expect(teks()).toContain('Juga telat, tenggat')
    expect(teks()).not.toContain('hari ini juga')
    expect(teks()).toContain('1 lagi jatuh hari ini')
  })

  it('mengganti dan mengingat tema', async () => {
    server()
    const { halaman } = await buka()
    const tombol = halaman.get('[data-aksi="tema"]')

    await tombol.trigger('click')
    expect(document.documentElement.dataset.tema).toBe('terang')
    await tombol.trigger('click')
    expect(localStorage.getItem('tema')).toBe('gelap')
    await tombol.trigger('click')
    expect(document.documentElement.dataset.tema).toBeUndefined()
  })
})
