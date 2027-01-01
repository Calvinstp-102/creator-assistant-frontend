// Modul dimatikan: menu dan halamannya hilang, halaman lain tidak memanggil API-nya.
import { modulSaya, u, type KodeOpsional } from '.'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { modulAktif } from '../global/app'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { useModulStore } from '../global/stores/modul'
import { useAkunStore } from '../modules/akun/stores/akun'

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
const ENDPOINT: Record<KodeOpsional, RegExp> = {
  dashboard: /^\/kanal\/[^/]+\/(ringkasan|video)/,
  laporan: /^\/(laporan|notifikasi)/,
  tanya: /^\/(percakapan|kuota)/,
  rencana: /^\/(rencana|kalender(?!\/[^/]+\/(tahap|angka|draf)))/,
  episode: /^\/(ide|kalender\/[^/]+\/(tahap|angka|draf))/,
}

const HALAMAN = [
  '/',
  '/dashboard',
  '/angka',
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
/** Isi GET /modul; null: gagal. */
let modul: ReturnType<typeof modulSaya> | null
/** Pengguna yang sedang masuk. */
let pengguna = orang
/** Isi PUT yang dikirim. */
let kiriman: unknown[] = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-30T05:00:00Z'))
  diminta = []
  modul = modulSaya()
  pengguna = orang
  kiriman = []
  document.cookie = 'XSRF-TOKEN=uji'
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (alamat, pilihan) => {
      const jalur = String(alamat).replace('/api', '')
      diminta.push(jalur)
      if (jalur === '/modul' && modul) return new Response(JSON.stringify({ data: modul, meta }))
      if (jalur === '/saya') return new Response(JSON.stringify({ data: pengguna, meta }))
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
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function buka(alamat: string, riwayat = createMemoryHistory()) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(riwayat)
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

type Halaman = Awaited<ReturnType<typeof buka>>['halaman']
/** Tiap menu dengan sub menunya: 'Kanal: Angka, Sambungan'. */
const menu = (halaman: Halaman) =>
  halaman.findAll('nav.atas > *').map((m) => {
    const sub = m.findAll('li a').map((a) => a.text())
    return sub.length ? `${m.get('button').text()}: ${sub.join(', ')}` : m.text()
  })
/** Semua tautan di halaman, termasuk menu dan lonceng. */
const tautan = (halaman: Halaman) => halaman.findAll('a').map((a) => a.attributes('href') ?? '')

const KANAL = 'Kanal: Angka, Laporan mingguan, Sambungan'
const EPISODE = 'Episode: Daftar episode, Ide tersimpan'
const JADWAL = 'Jadwal: Kalender, Rencana minggu depan'
const SEMUA_MENU = ['Beranda', KANAL, EPISODE, JADWAL, 'Tanya']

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
    mati: KodeOpsional
    ikutMati?: KodeOpsional[]
    menu: string[]
    halaman: string[]
    terlarang: RegExp
  }[] = [
    {
      mati: 'dashboard',
      menu: ['Kanal: Laporan mingguan, Sambungan', EPISODE, JADWAL, 'Tanya'],
      halaman: ['/', '/dashboard', '/angka'],
      terlarang: /^\/(angka|dashboard)?$/,
    },
    {
      mati: 'laporan',
      menu: ['Beranda', 'Kanal: Angka, Sambungan', EPISODE, JADWAL, 'Tanya'],
      halaman: ['/notifikasi', '/laporan'],
      terlarang: /laporan|notifikasi/,
    },
    {
      mati: 'tanya',
      menu: ['Beranda', KANAL, EPISODE, JADWAL],
      halaman: ['/chat'],
      terlarang: /^\/chat/,
    },
    {
      mati: 'rencana',
      ikutMati: ['episode'],
      menu: ['Beranda', KANAL, 'Tanya'],
      halaman: ['/kalender', '/rencana', '/ide', '/episode', `/episode/${u(5)}`],
      terlarang: /^\/(kalender|rencana|ide|episode)/,
    },
    {
      mati: 'episode',
      menu: ['Beranda', KANAL, JADWAL, 'Tanya'],
      halaman: ['/ide', '/episode', `/episode/${u(5)}`],
      terlarang: /^\/(episode|ide)/,
    },
  ]

  it.each(KASUS)('$mati mati: menu dan halamannya hilang, API-nya tidak dipanggil', async (k) => {
    modul = modulSaya({ mati: [k.mati] })
    const mati = [k.mati, ...(k.ikutMati ?? [])]

    for (const alamat of k.halaman) {
      const { halaman, router } = await buka(alamat)
      expect(router.currentRoute.value.path, alamat).not.toBe(alamat)
      for (const nama of mati) expect(modulAktif(nama)).toBe(false)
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
    modul = modulSaya({ mati: ['dashboard'] })
    expect((await buka('/')).router.currentRoute.value.fullPath).toBe('/kanal?tab=laporan')

    modul = modulSaya({ mati: ['dashboard', 'laporan'] })
    expect((await buka('/')).router.currentRoute.value.fullPath).toBe('/kanal?tab=sambungan')

    // Menu bisa dikosongkan pengelola.
    modul = { ...modulSaya({ mati: ['dashboard'] }), menu: [] }
    expect((await buka('/')).router.currentRoute.value.path).toBe('/pengaturan')
  })

  it('dashboard mati: alamat lama Angka ke Sambungan, dan pilih video hilang', async () => {
    modul = modulSaya({ mati: ['dashboard'] })
    const kanalnya = (await buka('/kanal?tab=angka')).halaman
    expect(kanalnya.find('nav.atas').text()).not.toContain('Angka')
    expect(kanalnya.find('h1').text()).toBe('Sambungan kanal')
    kanalnya.unmount()

    const episodenya = (await buka(`/episode/${u(5)}`)).halaman
    expect(episodenya.text()).toContain('Memilih video sedang tidak tersedia.')
    expect(episodenya.find('[data-aksi="pilih-video"]').exists()).toBe(false)
  })

  it('laporan mati: lonceng, menu, dan tautan laporan hilang', async () => {
    modul = modulSaya({ mati: ['laporan'] })
    const jadwal = (await buka('/kalender')).halaman
    expect(jadwal.text()).not.toContain('Laporan mingguan')
    expect(tautan(jadwal)).not.toContain('/notifikasi')
    jadwal.unmount()

    const { halaman } = await buka('/kanal?tab=laporan')
    expect(halaman.text()).not.toContain('Laporan mingguan')
    expect(halaman.find('h1').text()).toBe('Sambungan kanal')
  })

  it('tanya mati: kotak tanya dan "Bahas di Tanya" hilang', async () => {
    modul = modulSaya({ mati: ['tanya'] })
    const hariIni = (await buka('/')).halaman
    expect(hariIni.find('#tanya').exists()).toBe(false)
    hariIni.unmount()

    const { halaman } = await buka('/ide')
    expect(halaman.find('[data-aksi="jadikan"]').exists()).toBe(true)
    expect(halaman.find('[data-aksi="bahas"]').exists()).toBe(false)
  })

  it('episode mati: item jadwal membuka dialog ubah, tahap tidak ditagih', async () => {
    modul = modulSaya({ mati: ['episode'] })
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
      modul = modulSaya({ mati: [mati] })
      const { halaman } = await buka('/pengaturan')

      for (const nama of hilang) expect(halaman.find(`[name="${nama}"]`).exists(), nama).toBe(false)
      for (const nama of [...tetap, 'email_kanal_terputus'])
        expect(halaman.find(`[name="${nama}"]`).exists(), nama).toBe(true)

      await halaman.get('form').trigger('submit')
      await flushPromises()
      expect(kiriman).toEqual([pengaturan])
    },
  )

  it('akun dan kanal menyala walau daftar modul belum ada', () => {
    setActivePinia(createPinia())
    expect(modulAktif('akun')).toBe(true)
    expect(modulAktif('kanal')).toBe(true)
    expect(modulAktif('episode')).toBe(false)
  })
})

describe('memuat daftar modul', () => {
  const tekan = async (halaman: Halaman, aksi: string) => {
    await halaman.get(`[data-aksi="${aksi}"]`).trigger('click')
    await flushPromises()
    await flushPromises()
  }

  it('sekali per akun, sebelum halaman memanggil API-nya', async () => {
    const { router } = await buka('/kalender')
    await router.push('/chat')
    await flushPromises()

    expect(diminta.filter((a) => a === '/modul')).toHaveLength(1)
    expect(diminta.slice(0, 2)).toEqual(['/saya', '/modul'])
  })

  it('gagal: pesan dan Coba lagi, halaman yang diminta dibuka sesudah berhasil', async () => {
    modul = null
    // Seperti di peramban: alamatnya sudah ada di riwayat sebelum aplikasi dipasang.
    const riwayat = createMemoryHistory()
    riwayat.replace('/kanal?tab=laporan')
    const { halaman, router } = await buka('/kanal?tab=laporan', riwayat)
    expect(halaman.get('main').text()).toContain('Menu gagal dimuat')
    expect(halaman.get('main [role="alert"]').text()).toBe('Server sibuk.')
    expect(menu(halaman)).toEqual([])
    expect(diminta.filter((a) => !['/saya', '/modul'].includes(a))).toEqual([])

    await tekan(halaman, 'ulang-modul')
    expect(halaman.get('main').text()).toContain('Menu gagal dimuat')

    modul = modulSaya()
    await tekan(halaman, 'ulang-modul')
    expect(router.currentRoute.value.fullPath).toBe('/kanal?tab=laporan')
    expect(halaman.get('h1').text()).toBe('Laporan mingguan')
    expect(menu(halaman)).toEqual(SEMUA_MENU)
  })

  it('gagal: Pengaturan tetap terbuka supaya bisa keluar', async () => {
    modul = null
    const { halaman, router } = await buka('/pengaturan')
    expect(router.currentRoute.value.path).toBe('/pengaturan')
    expect(halaman.text()).toContain('Modul gagal dimuat')
    expect(halaman.find('input[name="email_akun"]').exists()).toBe(true)

    modul = modulSaya()
    await tekan(halaman, 'ulang-modul')
    expect(menu(halaman)).toEqual(SEMUA_MENU)
  })

  it('ganti akun: modul dan menu akun lama tidak terbawa, juga jawaban yang terlambat', async () => {
    modul = modulSaya({ mati: ['tanya', 'laporan'], pengelola: true })
    const { halaman, router } = await buka('/')
    expect(menu(halaman)).not.toContain('Tanya')

    const akun = useAkunStore()
    const toko = useModulStore()
    akun.pengguna = null
    await flushPromises()
    expect(toko.isi).toBeNull()
    expect(toko.pengelola).toBe(false)

    // Jawaban akun kedua ditahan, lalu akun ketiga masuk lebih dulu.
    const asli = globalThis.fetch
    let lepas = () => {}
    vi.stubGlobal('fetch', (async (alamat, pilihan) => {
      if (String(alamat) !== '/api/modul') return asli(alamat, pilihan)
      await new Promise<void>((selesai) => (lepas = selesai))
      return new Response(JSON.stringify({ data: modulSaya({ mati: ['rencana'] }), meta }))
    }) satisfies typeof fetch)
    akun.pengguna = { ...orang, id: u(2) }
    await flushPromises()
    akun.pengguna = null
    await flushPromises()
    vi.stubGlobal('fetch', asli)
    modul = modulSaya()
    akun.pengguna = { ...orang, id: u(3) }
    await router.push('/')
    lepas()
    await flushPromises()

    expect(menu(halaman)).toEqual(SEMUA_MENU)
    expect(diminta).toContain('/notifikasi?halaman=1')
  })

  it('modul mati untuk satu akun tidak memengaruhi akun lain', async () => {
    modul = modulSaya({ mati: ['episode'] })
    const a = await buka('/ide')
    expect(a.router.currentRoute.value.path).toBe('/')
    a.halaman.unmount()

    modul = modulSaya()
    pengguna = { ...orang, id: u(2) }
    const b = await buka('/ide')
    expect(b.router.currentRoute.value.path).toBe('/ide')
  })
})

describe('menu dua tingkat', () => {
  const nav = (halaman: Halaman) => halaman.get('nav.atas')
  const tombol = (halaman: Halaman, nama: string, wadah = 'nav.atas') =>
    halaman.findAll(`${wadah} button`).find((b) => b.text() === nama)!

  async function bukaTerpasang(alamat = '/') {
    const pinia = createPinia()
    setActivePinia(pinia)
    const router = buatRouter(createMemoryHistory())
    await router.push(alamat)
    const halaman = mount(App, { attachTo: document.body, global: { plugins: [pinia, router] } })
    await flushPromises()
    return { halaman, router }
  }

  it('dibuka tombolnya, satu per satu; Esc menutup dan mengembalikan fokus', async () => {
    const { halaman } = await bukaTerpasang()
    const kanalnya = tombol(halaman, 'Kanal')
    const sub = halaman.get(`[id="${kanalnya.attributes('aria-controls')}"]`)
    expect(kanalnya.attributes('aria-expanded')).toBe('false')
    expect(sub.isVisible()).toBe(false)

    await kanalnya.trigger('click')
    expect(kanalnya.attributes('aria-expanded')).toBe('true')
    expect(sub.isVisible()).toBe(true)

    await tombol(halaman, 'Jadwal').trigger('click')
    expect(
      nav(halaman)
        .findAll('[aria-expanded="true"]')
        .map((b) => b.text()),
    ).toEqual(['Jadwal'])

    nav(halaman).get<HTMLElement>('a[href="/rencana"]').element.focus()
    await nav(halaman).get('a[href="/rencana"]').trigger('keydown', { key: 'Escape' })
    expect(nav(halaman).find('[aria-expanded="true"]').exists()).toBe(false)
    expect(document.activeElement).toBe(tombol(halaman, 'Jadwal').element)
    halaman.unmount()
  })

  it('tertutup sesudah memilih, menekan di luar, atau fokus keluar', async () => {
    const { halaman, router } = await bukaTerpasang()
    const terbuka = () => nav(halaman).find('[aria-expanded="true"]').exists()

    await tombol(halaman, 'Kanal').trigger('click')
    await nav(halaman).get('a[href="/angka"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/angka')
    expect(terbuka()).toBe(false)

    await tombol(halaman, 'Kanal').trigger('click')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(terbuka()).toBe(false)

    await tombol(halaman, 'Kanal').trigger('click')
    const luar = halaman.get('header a[href="/pengaturan"]').element
    await tombol(halaman, 'Kanal').trigger('focusout', { relatedTarget: luar })
    expect(terbuka()).toBe(false)
    halaman.unmount()
  })

  it('di HP sub menu muncul di lembar pilihan, lalu tertutup sesudah memilih', async () => {
    const { halaman, router } = await bukaTerpasang()
    await tombol(halaman, 'Episode', 'nav.dok').trigger('click')
    const lembar = halaman.get('dialog')
    expect(lembar.get('h2').text()).toBe('Episode')
    expect(lembar.findAll('a').map((a) => a.text())).toEqual(['Daftar episode', 'Ide tersimpan'])
    expect(document.activeElement).toBe(lembar.get('a').element)

    await lembar.trigger('keydown', { key: 'Escape' })
    expect(halaman.find('dialog').exists()).toBe(false)

    await tombol(halaman, 'Episode', 'nav.dok').trigger('click')
    await halaman.get('dialog a[href="/ide"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/ide')
    expect(halaman.find('dialog').exists()).toBe(false)
    halaman.unmount()
  })

  it('di HP paling banyak lima tombol; sisanya di Lainnya', async () => {
    modul = modulSaya({
      menuLain: [
        { nama: 'Status', ikon: 'sistem', isi: ['Status', 'kanal', '/status'] },
        { nama: 'Lagi', ikon: 'buka', isi: [['Notifikasi', 'laporan', '/notifikasi']] },
      ],
    })
    const { halaman } = await bukaTerpasang()
    expect(halaman.findAll('nav.dok .butir').map((b) => b.text())).toEqual([
      'Beranda',
      'Kanal',
      'Episode',
      'Jadwal',
      'Lainnya',
    ])
    await tombol(halaman, 'Lainnya', 'nav.dok').trigger('click')
    expect(halaman.findAll('dialog a').map((a) => a.text())).toEqual([
      'Tanya',
      'Status',
      'Notifikasi',
    ])
    halaman.unmount()
  })

  it('menu tanpa halaman, milik modul tanpa folder, atau ke modul mati tidak tampil', async () => {
    modul = modulSaya({
      mati: ['tanya'],
      modulLain: [{ kode: 'kolaborasi', nama: 'Kolaborasi' }],
      menuLain: [
        { nama: 'Kolaborasi', ikon: 'ide', isi: ['Kolaborasi', 'kolaborasi', '/kolaborasi'] },
        { nama: 'Menumpang', ikon: 'ide', isi: ['Menumpang', 'kolaborasi', '/angka'] },
        { nama: 'Salah', ikon: 'ide', isi: [['Salah ketik', 'kanal', '/kanall']] },
        { nama: 'Mati', ikon: 'ide', isi: ['Mati', 'kanal', '/chat'] },
        { nama: 'Ikon asing', ikon: 'roket', isi: ['Ikon asing', 'kanal', '/status'] },
      ],
    })
    const { halaman } = await buka('/')
    expect(menu(halaman)).toEqual(['Beranda', KANAL, EPISODE, JADWAL, 'Ikon asing'])
  })

  it('menu ke halaman masuk atau persetujuan diabaikan, jadi "/" tidak berputar', async () => {
    const dasar = modulSaya({ mati: ['dashboard'] })
    const keluar = ['/masuk', '/persetujuan'].map((alamat, i) => ({
      id: u(2000 + i),
      nama: alamat,
      alamat,
      ikon: null,
      modul: 'akun',
      anak: [],
    }))
    modul = { ...dasar, menu: [...keluar, ...dasar.menu] }
    const { halaman, router } = await buka('/')
    expect(router.currentRoute.value.fullPath).toBe('/kanal?tab=laporan')
    expect(menu(halaman)[0]).toBe(KANAL.replace('Angka, ', ''))
    halaman.unmount()
  })
})
