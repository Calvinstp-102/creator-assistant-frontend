// Modul dimatikan: menu dan halamannya hilang, halaman lain tidak memanggil API-nya.
import { u } from '.'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { modulAktif, type NamaModul } from '../global/app'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { MODUL } from '../modules'

const AWAL = { ...MODUL }
type Opsional = keyof typeof MODUL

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
const item = {
  id: u(4),
  judul: 'Servis AC',
  jadwal_pada: '2027-01-02',
  status: 'dijadwalkan',
  terbit_pada: null,
  video_id: null,
}
const bertahap = {
  ...item,
  tahap: [{ tahap: 'edit', tenggat: '2026-12-28', selesai_pada: null }],
}
const terbit = { ...item, id: u(5), status: 'terbit', terbit_pada: '2026-12-29' }

const notifikasi = [
  {
    jenis: 'jadwal_dekat',
    data: { kalender_item_id: u(4), judul: 'A', jadwal_pada: '2027-01-02', sisa_hari: 1 },
  },
  { jenis: 'ide_lama', data: { ide_id: u(9), judul: 'B', hari: 30 } },
  { jenis: 'tonggak_subscriber', data: { jumlah: 100 } },
].map((n, i) => ({ ...n, id: u(20 + i), dibaca_pada: null, dibuat_pada: meta.data_sampai }))

// Sengaja tidak memakai nilai bawaan, supaya ketahuan bila Simpan menggantinya.
const pengaturan = {
  hari_tanpa_upload: 9,
  email_laporan: false,
  email_pengingat: false,
  email_kanal_terputus: false,
  target_jumlah: 3,
  target_periode: 'bulan',
  ingatkan_momen: false,
}

const data = (isi: unknown) => [200, { data: isi, meta }] as const

function jawab(metode: string, alamat: string) {
  const rute: Record<string, unknown> = {
    '/saya': orang,
    '/pengaturan': pengaturan,
    '/kanal': [kanal],
    '/kalender/tertunggak': { items: [], terpotong: false },
    [`/kalender/${u(5)}`]: terbit,
    [`/kalender/${u(5)}/angka`]: { video: null, hari1: null, hari7: null },
    [`/kalender/${u(5)}/tahap`]: { items: [] },
    '/notifikasi?halaman=1': {
      items: notifikasi,
      halaman: 1,
      total_halaman: 1,
      total: 3,
      belum_dibaca: 3,
    },
    '/ide?status=aktif&halaman=1': {
      items: [
        { id: u(9), judul: 'B', catatan: null, status: 'aktif', disentuh_pada: meta.data_sampai },
      ],
      halaman: 1,
      total_halaman: 1,
      total: 1,
      jumlah: { aktif: 1, arsip: 0 },
    },
  }
  if (alamat.startsWith('/kalender/bulan')) {
    const items = alamat.endsWith('2027-01') ? [bertahap] : []
    return data({ items, terpotong: false, momen: [], target: null })
  }
  if (alamat.startsWith('/kalender?'))
    return data({ items: [item], halaman: 1, total_halaman: 1, total: 1 })
  return metode === 'GET' && alamat in rute
    ? data(rute[alamat])
    : ([500, { kode: 'x', pesan: 'Server sibuk.' }] as const)
}

/** Endpoint milik tiap modul opsional, sesuai docs/openapi.yaml. */
const ENDPOINT: Record<Opsional, RegExp> = {
  dashboard: /^\/kanal\/[^/]+\/(ringkasan|video)/,
  laporan: /^\/(laporan|notifikasi)/,
  tanya: /^\/(percakapan|kuota)/,
  rencana: /^\/(rencana|kalender(?!\/[^/]+\/(tahap|angka|draf)))/,
  episode: /^\/(ide|kalender\/[^/]+\/(tahap|angka|draf))/,
}

const HALAMAN = [
  '/',
  '/dashboard',
  '/kalender',
  `/kalender?episode=${u(5)}`,
  '/rencana',
  '/ide',
  '/episode',
  `/episode/${u(5)}`,
  '/chat',
  '/notifikasi',
  '/laporan',
  '/kanal',
  '/kanal?tab=angka',
  '/kanal?tab=laporan',
  '/kanal?tab=sambungan&hasil=tersambung',
  '/pengaturan',
]

let diminta: string[] = []
/** Isi PUT yang dikirim. */
let kiriman: unknown[] = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-30T05:00:00Z'))
  diminta = []
  kiriman = []
  document.cookie = 'XSRF-TOKEN=uji'
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (alamat, pilihan) => {
      const jalur = String(alamat).replace('/api', '')
      diminta.push(jalur)
      if (pilihan?.method === 'PUT') {
        kiriman.push(JSON.parse(String(pilihan.body)))
        return new Response(JSON.stringify({ data: pengaturan, meta }))
      }
      const [status, isi] = jawab(pilihan?.method ?? 'GET', jalur)
      return new Response(JSON.stringify(isi), { status })
    }),
  )
})
afterEach(() => {
  Object.assign(MODUL, AWAL)
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function buka(alamat: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  await flushPromises()
  return { halaman, router }
}

async function kunjungiSemua() {
  for (const alamat of HALAMAN) {
    const { halaman } = await buka(alamat)
    halaman.unmount()
  }
}

const menu = (halaman: Awaited<ReturnType<typeof buka>>['halaman']) =>
  halaman.findAll('nav.atas a').map((a) => a.text())
/** Semua tautan di halaman, termasuk menu dan lonceng. */
const tautan = (halaman: Awaited<ReturnType<typeof buka>>['halaman']) =>
  halaman.findAll('a').map((a) => a.attributes('href') ?? '')

const SEMUA_MENU = ['Data', 'Episode', 'Tanya']

describe('sakelar modul', () => {
  it('semua aktif: menu lengkap dan tiap modul memanggil API-nya', async () => {
    const { halaman } = await buka('/')
    expect(menu(halaman)).toEqual(SEMUA_MENU)
    halaman.unmount()

    await kunjungiSemua()

    for (const [nama, pola] of Object.entries(ENDPOINT)) {
      expect(
        diminta.some((a) => pola.test(a)),
        nama,
      ).toBe(true)
    }
  })

  const KASUS: {
    mati: Opsional
    ikutMati?: Opsional[]
    menu: string[]
    halaman: string[]
    terlarang: RegExp
  }[] = [
    {
      mati: 'dashboard',
      // Tanpa halaman Data, Laporan dan Sambungan dibuka dari menu Kanal.
      menu: ['Episode', 'Kanal', 'Tanya'],
      halaman: ['/dashboard'],
      terlarang: /^$/,
    },
    { mati: 'laporan', menu: SEMUA_MENU, halaman: ['/notifikasi', '/laporan'], terlarang: /^$/ },
    {
      mati: 'tanya',
      menu: ['Data', 'Episode'],
      halaman: ['/chat'],
      terlarang: /^$/,
    },
    {
      mati: 'rencana',
      ikutMati: ['episode'],
      menu: ['Data', 'Tanya'],
      halaman: ['/kalender', '/rencana', '/ide', '/episode', `/episode/${u(5)}`],
      terlarang: /^\/(kalender|rencana|ide|episode)/,
    },
    {
      mati: 'episode',
      menu: SEMUA_MENU,
      halaman: ['/ide', '/episode', `/episode/${u(5)}`],
      terlarang: /^\/episode/,
    },
  ]

  it.each(KASUS)('$mati mati: menu dan halamannya hilang, API-nya tidak dipanggil', async (k) => {
    MODUL[k.mati] = false
    const mati = [k.mati, ...(k.ikutMati ?? [])]
    for (const nama of mati) expect(modulAktif(nama)).toBe(false)

    for (const alamat of k.halaman) {
      const { halaman, router } = await buka(alamat)
      expect(router.currentRoute.value.path, alamat).not.toBe(alamat)
      halaman.unmount()
    }

    for (const alamat of HALAMAN) {
      const { halaman } = await buka(alamat)
      expect(menu(halaman), alamat).toEqual(k.menu)
      for (const href of tautan(halaman)) expect(href, alamat).not.toMatch(k.terlarang)
      halaman.unmount()
    }

    for (const nama of mati) expect(diminta.filter((a) => ENDPOINT[nama].test(a))).toEqual([])
  })

  it('dashboard mati: "/" membuka menu aktif pertama', async () => {
    MODUL.dashboard = false
    expect((await buka('/')).router.currentRoute.value.path).toBe('/episode')

    MODUL.episode = false
    expect((await buka('/')).router.currentRoute.value.path).toBe('/kalender')

    MODUL.rencana = false
    expect((await buka('/')).router.currentRoute.value.path).toBe('/kanal')
  })

  it('dashboard mati: tab Angka dan pilih video hilang', async () => {
    MODUL.dashboard = false
    const kanalnya = (await buka('/kanal?tab=angka')).halaman
    expect(kanalnya.find('.tab-kanal').text()).not.toContain('Angka')
    expect(kanalnya.find('h1').text()).toBe('Sambungan kanal')
    kanalnya.unmount()

    const episodenya = (await buka(`/episode/${u(5)}`)).halaman
    expect(episodenya.text()).toContain('Memilih video sedang tidak tersedia.')
    expect(episodenya.find('[data-aksi="pilih-video"]').exists()).toBe(false)
  })

  it('laporan mati: lonceng, tab, dan tautan laporan hilang', async () => {
    MODUL.laporan = false
    const jadwal = (await buka('/kalender')).halaman
    expect(jadwal.text()).not.toContain('Laporan mingguan')
    expect(tautan(jadwal)).not.toContain('/notifikasi')
    jadwal.unmount()

    const { halaman } = await buka('/kanal?tab=laporan')
    expect(halaman.find('.tab-kanal').text()).not.toContain('Laporan mingguan')
  })

  it('tanya mati: kotak tanya dan "Bahas di Tanya" hilang', async () => {
    MODUL.tanya = false
    const hariIni = (await buka('/')).halaman
    expect(hariIni.find('#tanya').exists()).toBe(false)
    hariIni.unmount()

    const { halaman } = await buka('/ide')
    expect(halaman.find('[data-aksi="jadikan"]').exists()).toBe(true)
    expect(halaman.find('[data-aksi="bahas"]').exists()).toBe(false)
  })

  it('episode mati: item jadwal membuka dialog ubah, tahap tidak ditagih', async () => {
    MODUL.episode = false
    const { halaman, router } = await buka('/kalender')
    await halaman.get('[data-aksi="item"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/kalender')
    expect(halaman.text()).toContain('Servis AC')
    expect(halaman.find('dialog').exists()).toBe(true)
    expect(halaman.find('[data-aksi="detail"]').exists()).toBe(false)
    expect(halaman.text()).not.toContain('telat')
  })

  const ISIAN = {
    laporan: ['email_laporan'],
    rencana: [
      'hari_tanpa_upload',
      'email_pengingat',
      'pakai_target',
      'target_jumlah',
      'ingatkan_momen',
    ],
  }
  it.each([
    { mati: 'laporan', hilang: ISIAN.laporan, tetap: ISIAN.rencana },
    { mati: 'rencana', hilang: ISIAN.rencana, tetap: ISIAN.laporan },
  ] as const)(
    '$mati mati: isian Pengaturan miliknya hilang, nilainya tetap terkirim saat Simpan',
    async ({ mati, hilang, tetap }) => {
      MODUL[mati] = false
      const { halaman } = await buka('/pengaturan')

      for (const nama of hilang) expect(halaman.find(`[name="${nama}"]`).exists(), nama).toBe(false)
      for (const nama of [...tetap, 'email_kanal_terputus'])
        expect(halaman.find(`[name="${nama}"]`).exists(), nama).toBe(true)

      await halaman.get('form').trigger('submit')
      await flushPromises()
      expect(kiriman).toEqual([pengaturan])
    },
  )

  it('akun dan kanal tidak bisa dimatikan', () => {
    expect(Object.keys(MODUL)).toEqual(['dashboard', 'laporan', 'tanya', 'rencana', 'episode'])
    Object.assign(MODUL, { akun: false, kanal: false })
    for (const nama of ['akun', 'kanal'] satisfies NamaModul[]) expect(modulAktif(nama)).toBe(true)
    Reflect.deleteProperty(MODUL, 'akun')
    Reflect.deleteProperty(MODUL, 'kanal')
  })
})
