// Halaman Data: susunan boleh beda per desain, permintaan dan nilainya tidak.
import { u } from '.'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { DESAIN, pilihDesain, type Desain } from '../global/tema'
import { MODUL } from '../modules'
import { SUSUNAN } from '../modules/dashboard/susunan'

const AWAL = { ...MODUL }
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

// Halaman uji sebelumnya ikut bereaksi saat desain diganti, jadi dilepas dulu.
enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T03:00:00Z') })
  diminta = []
  vi.stubGlobal('fetch', (async (alamat) => {
    const jalur = String(alamat).replace('/api', '')
    diminta.push(jalur)
    return jalur in RUTE
      ? new Response(JSON.stringify({ data: RUTE[jalur], meta }))
      : new Response(JSON.stringify({ kode: 'x', pesan: 'Server sibuk.' }), { status: 500 })
  }) satisfies typeof fetch)
})
afterEach(() => {
  Object.assign(MODUL, AWAL)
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

describe('halaman Data di tiap desain', () => {
  it('memanggil endpoint yang sama, sekali saja, dan menampilkan nilai yang sama', async () => {
    const hasil = []
    for (const kunci of KUNCI_DESAIN) {
      pilihDesain(kunci)
      diminta = []
      const { halaman } = await buka()
      hasil.push({ kunci, diminta: [...diminta].sort(), isi: isiKartu(halaman) })
      halaman.unmount()
    }

    const acuan = hasil[0]!
    expect(new Set(acuan.diminta).size).toBe(acuan.diminta.length)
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
      expect(h.isi, h.kunci).toEqual(acuan.isi)
    }
  })

  it.each(KUNCI_DESAIN)('%s: tiap kartu dipasang sekali dan barisnya penuh', async (kunci) => {
    pilihDesain(kunci)
    const { halaman } = await buka()
    const susunan = SUSUNAN[kunci].flatMap((baris) => baris.flatMap((kolom) => kolom.isi))

    expect(urutan(halaman)).toEqual(susunan)
    expect(new Set(susunan).size).toBe(12)
    for (const baris of SUSUNAN[kunci])
      expect(baris.reduce((jumlah, kolom) => jumlah + kolom.lebar, 0)).toBe(12)
  })

  it.each(KUNCI_DESAIN)('%s: kerangkanya punya menu, pengaturan, dan mode', async (kunci) => {
    pilihDesain(kunci)
    const { halaman } = await buka()

    for (const nav of ['nav.atas', 'nav.dok']) {
      expect(halaman.findAll(`${nav} a`).map((a) => a.text())).toEqual(['Data', 'Episode', 'Tanya'])
      expect(halaman.get(`${nav} a[aria-current="page"]`).text()).toBe('Data')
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
    Object.assign(MODUL, { rencana: false, tanya: false })
    const { halaman } = await buka()

    expect(urutan(halaman)).toEqual(['pv', 'wt', 'sd', 'ts', 'cpv', 'cwt', 'subhari', 'video'])
    expect(diminta.filter((a) => /^\/(kalender|percakapan|kuota)/.test(a))).toEqual([])
  })
})

describe('alamat lama halaman Kanal', () => {
  it.each([
    ['/kanal', '/'],
    ['/kanal?tab=angka', '/'],
    ['/kanal?tab=laporan', '/kanal?tab=laporan'],
    ['/kanal?tab=sambungan', '/kanal?tab=sambungan'],
    ['/kanal?hasil=ditolak', '/kanal?hasil=ditolak'],
  ])('%s membuka %s', async (alamat, tujuan) => {
    const { halaman, router } = await buka(alamat)

    expect(router.currentRoute.value.fullPath).toBe(tujuan)
    expect(halaman.get('nav.atas a[aria-current="page"]').text()).toBe('Data')
  })

  it('ide dan rencana tetap terjangkau dari menu Episode', async () => {
    const { halaman } = await buka('/kalender')

    for (const ke of ['/ide', '/rencana'])
      expect(halaman.find(`main a[href="${ke}"]`).exists(), ke).toBe(true)
  })
})
