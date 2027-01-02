// Beranda dan Angka: susunan boleh beda per desain, permintaan dan nilainya tidak.
import { modulSaya, u } from '.'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { DESAIN, pilihDesain, type Desain } from '../global/tema'
import { ANGKA, BERANDA } from '../modules/dashboard/susunan'

const KUNCI_DESAIN = Object.keys(DESAIN) as Desain[]
const meta = { data_sampai: '2026-12-28', kecukupan: 'cukup' }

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
      terbit_pada: '2026-12-26T20:00:00+00:00',
      durasi: 3725,
      views: 200,
      menit_ditonton: 120,
      sub_masuk: 0,
    },
  ],
}
const bulan = (items: unknown[]) => ({
  items,
  terpotong: false,
  momen: [{ nama: 'Tahun Baru', tanggal: '2027-01-01', perkiraan: false }],
  target: {
    periode: 'minggu',
    jumlah: 2,
    terbit: 1,
    mulai: '2026-12-28',
    sampai: '2027-01-03',
  },
})
const RUTE: Record<string, unknown> = {
  '/saya': {
    id: u(1),
    nama: 'Ani Lestari',
    email: 'ani@example.com',
    zona_waktu: 'Asia/Jakarta',
    perlu_setuju: false,
    versi_ketentuan: 1,
  },
  '/kanal': [
    {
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
    },
  ],
  [`/kanal/${u(7)}/ringkasan?periode=28`]: {
    periode: 28,
    sampai_tanggal: '2026-12-28',
    agregat: { views: 1284, menit_ditonton: 5772, sub_masuk: 23, sub_keluar: 4 },
    sub_total: { nilai: 212, tanggal: '2026-12-30' },
    harian: [
      { tanggal: '2026-12-26', views: 78, menit_ditonton: 302, sub_masuk: 3, sub_keluar: 0 },
      { tanggal: '2026-12-28', views: 41, menit_ditonton: null, sub_masuk: null, sub_keluar: 1 },
    ],
  },
  [`/kanal/${u(7)}/video?periode=28&urut=views&halaman=1`]: video,
  [`/kanal/${u(7)}/video?periode=28&urut=terbit_pada&halaman=1`]: video,
  '/susunan-widget': { isi: null },
  '/kalender/tertunggak': { items: [], terpotong: false },
  '/kalender/bulan?bulan=2026-12': bulan([]),
  '/kalender/bulan?bulan=2027-01': bulan([
    {
      id: u(4),
      judul: 'Servis AC',
      jadwal_pada: '2027-01-02',
      status: 'dijadwalkan',
      terbit_pada: null,
      video_id: null,
      tahap: [{ tahap: 'edit', tenggat: '2026-12-28', selesai_pada: null }],
    },
  ]),
  [`/kalender/${u(4)}/tahap`]: {
    items: [
      {
        tahap: 'edit',
        tenggat: '2026-12-28',
        selesai_pada: null,
        daftar_periksa: [{ teks: 'Potong jeda', selesai: false }],
      },
    ],
  },
  '/notifikasi?halaman=1': {
    items: [],
    halaman: 1,
    total_halaman: 1,
    total: 0,
    belum_dibaca: 0,
  },
}

let diminta: string[] = []
/** Isi GET /modul. */
let modul = modulSaya()

// Halaman uji sebelumnya ikut bereaksi saat desain diganti, jadi dilepas dulu.
enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T03:00:00Z') })
  diminta = []
  modul = modulSaya()
  vi.stubGlobal('fetch', (async (alamat) => {
    const jalur = String(alamat).replace('/api', '')
    diminta.push(jalur)
    if (jalur === '/modul') return new Response(JSON.stringify({ data: modul, meta }))
    return jalur in RUTE
      ? new Response(JSON.stringify({ data: RUTE[jalur], meta }))
      : new Response(JSON.stringify({ kode: 'x', pesan: 'Server sibuk.' }), { status: 500 })
  }) satisfies typeof fetch)
})
afterEach(() => {
  pilihDesain('sederhana')
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function buka(alamat = '/') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  await flushPromises()
  return { halaman, router }
}
type Halaman = Awaited<ReturnType<typeof buka>>['halaman']

/** Isi tiap kartu menurut namanya, tanpa bergantung urutan. */
const isiKartu = (halaman: Halaman) =>
  Object.fromEntries(
    halaman
      .findAll('[data-kartu]')
      .map((k) => [k.attributes('data-kartu')!, k.text().replace(/\s+/g, ' ')]),
  )
const urutan = (halaman: Halaman) =>
  halaman.findAll('[data-kartu]').map((k) => k.attributes('data-kartu'))

/** Kartu Beranda lalu Angka, supaya keduanya diperiksa sekaligus. */
const HALAMAN = [
  { nama: 'Beranda', alamat: '/', susunan: BERANDA, jumlah: 8 },
  { nama: 'Angka', alamat: '/angka', susunan: ANGKA, jumlah: 4 },
]
const PER_DESAIN = HALAMAN.flatMap((h) => KUNCI_DESAIN.map((kunci) => ({ ...h, kunci })))

describe('Beranda dan Angka di tiap desain', () => {
  it('memanggil endpoint yang sama, sekali saja, dan menampilkan nilai yang sama', async () => {
    const hasil = []
    for (const kunci of KUNCI_DESAIN) {
      pilihDesain(kunci)
      diminta = []
      const beranda = await buka('/')
      const dariBeranda = [...diminta].sort()
      const isi = isiKartu(beranda.halaman)
      beranda.halaman.unmount()

      diminta = []
      const angka = await buka('/angka')
      hasil.push({
        kunci,
        diminta: dariBeranda,
        diAngka: [...diminta].sort(),
        isi: { ...isi, ...isiKartu(angka.halaman) },
      })
      angka.halaman.unmount()
    }

    const acuan = hasil[0]!
    expect(Object.keys(acuan.isi)).toHaveLength(12)
    expect(new Set(acuan.diminta).size).toBe(acuan.diminta.length)
    expect(new Set(acuan.diAngka).size).toBe(acuan.diAngka.length)
    expect(acuan.diAngka).toEqual(
      expect.arrayContaining(Object.keys(RUTE).filter((a) => a.startsWith('/kanal'))),
    )
    expect(acuan.diAngka.filter((a) => /^\/(kalender|susunan)/.test(a))).toEqual([])
    expect(acuan.diminta).toEqual(
      expect.arrayContaining(Object.keys(RUTE).filter((a) => /^\/(kanal|kalender)/.test(a))),
    )
    expect(acuan.isi.pv).toContain('1.284')
    expect(acuan.isi.wt).toContain('96 j 12 m')
    expect(acuan.isi.sd).toContain('23')
    expect(acuan.isi.ts).toContain('212')
    expect(acuan.isi.video).toContain('Sambal bawang')
    expect(acuan.isi.hari).toContain('Potong jeda')
    expect(acuan.isi.target).toContain('1 dari 2')
    expect(acuan.isi.target).toContain('bukan dari YouTube')
    for (const h of hasil) {
      expect(h.diminta, h.kunci).toEqual(acuan.diminta)
      expect(h.diAngka, h.kunci).toEqual(acuan.diAngka)
      expect(h.isi, h.kunci).toEqual(acuan.isi)
    }
  })

  it.each(PER_DESAIN)('$nama $kunci: tiap kartu dipasang sekali dan barisnya penuh', async (k) => {
    pilihDesain(k.kunci)
    const { halaman } = await buka(k.alamat)
    const susunan = k.susunan[k.kunci].flatMap((baris) => baris.flatMap((kolom) => kolom.isi))

    expect(urutan(halaman)).toEqual(susunan)
    expect(new Set(susunan).size).toBe(k.jumlah)
    for (const baris of k.susunan[k.kunci])
      expect(baris.reduce((jumlah, kolom) => jumlah + kolom.lebar, 0)).toBe(12)
  })

  it('periode dipilih di Angka, dan keduanya menyebut asal YouTube', async () => {
    const beranda = (await buka('/')).halaman
    expect(beranda.find('[data-periode]').exists()).toBe(false)
    expect(beranda.find('.kepala-data a[href="https://www.youtube.com"]').exists()).toBe(true)
    beranda.unmount()

    const { halaman } = await buka('/angka')
    expect(halaman.findAll('[data-periode]')).toHaveLength(3)
    expect(halaman.find('.kepala-data a[href="https://www.youtube.com"]').exists()).toBe(true)
  })

  it.each(KUNCI_DESAIN)('%s: kerangkanya punya menu, pengaturan, dan mode', async (kunci) => {
    pilihDesain(kunci)
    const { halaman } = await buka()

    for (const nav of ['nav.atas', 'nav.dok']) {
      expect(halaman.findAll(`${nav} .butir`).map((a) => a.text())).toEqual([
        'Beranda',
        'Kanal',
        'Episode',
        'Jadwal',
        'Tanya',
      ])
      expect(halaman.get(`${nav} a[aria-current="page"]`).text()).toBe('Beranda')
    }
    expect(halaman.find('header a[href="/pengaturan"]').exists()).toBe(true)
    expect(halaman.find('header a[href="/notifikasi"]').exists()).toBe(true)
    expect(halaman.find('header [data-aksi="tema"]').exists()).toBe(true)
  })

  it('tidak memuat ulang dan tidak membuang isian saat desain diganti', async () => {
    const { halaman } = await buka('/chat')
    await halaman.get('textarea').setValue('Belum dikirim')
    const sebelum = diminta.length

    pilihDesain('koran-data')
    await flushPromises()

    expect(halaman.find('.kepala-koran').exists()).toBe(true)
    expect(halaman.get('textarea').element.value).toBe('Belum dikirim')
    expect(diminta).toHaveLength(sebelum)
  })

  it('tidak memasang kartu modul yang mati', async () => {
    modul = modulSaya({ mati: ['rencana', 'tanya'] })
    const { halaman, router } = await buka()
    expect(urutan(halaman)).toEqual(['pv', 'wt', 'sd', 'ts'])

    await router.push('/angka')
    await flushPromises()
    expect(urutan(halaman)).toEqual(['cpv', 'cwt', 'subhari', 'video'])
    expect(diminta.filter((a) => /^\/(kalender|percakapan|kuota)/.test(a))).toEqual([])
  })
})

describe('alamat lama', () => {
  it.each([
    ['/kanal', '/kanal?tab=sambungan', 'Sambungan'],
    ['/kanal?tab=angka', '/angka', 'Angka'],
    ['/kanal?tab=laporan', '/kanal?tab=laporan', 'Laporan mingguan'],
    ['/laporan', '/kanal?tab=laporan', 'Laporan mingguan'],
    ['/kanal?tab=sambungan', '/kanal?tab=sambungan', 'Sambungan'],
    ['/kanal?hasil=ditolak', '/kanal?hasil=ditolak&tab=sambungan', 'Sambungan'],
  ])('%s membuka %s', async (alamat, tujuan, menu) => {
    const { halaman, router } = await buka(alamat)

    expect(router.currentRoute.value.fullPath).toBe(tujuan)
    const nav = halaman.get('nav.atas')
    expect(nav.findAll('a[aria-current="page"]').map((a) => a.text())).toEqual([menu])
    expect(nav.get('button[aria-current]').text()).toBe('Kanal')
  })
})
