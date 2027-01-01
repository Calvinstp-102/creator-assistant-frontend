// Atur widget di Beranda: susunan di layar, yang dikirim ke server, dan isolasinya.
import { modulSaya, u } from '.'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import Sortable from 'sortablejs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { DESAIN, pilihDesain, type Desain } from '../global/tema'
import { useAkunStore } from '../modules/akun/stores/akun'
import { LEBAR_WIDGET, type Widget } from '../modules/dashboard/api'
import { useDashboardStore } from '../modules/dashboard/stores/dashboard'
import { useSusunanStore } from '../modules/dashboard/stores/susunan'
import { susunanDatar } from '../modules/dashboard/susunan'
import { BAWAAN } from '../modules/dashboard/widget'

const meta = { data_sampai: '2026-12-28', kecukupan: 'cukup' }
const orang = {
  id: u(1),
  nama: 'Ani',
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
/** Angkanya beda per rentang, supaya ketahuan bila rentangnya tertukar. */
const ringkasan = (periode: number) => ({
  periode,
  sampai_tanggal: '2026-12-28',
  agregat: { views: periode * 100, menit_ditonton: 90, sub_masuk: 5, sub_keluar: periode },
  sub_total: { nilai: 212, tanggal: '2026-12-30' },
  harian: [
    { tanggal: '2026-12-27', views: 7, menit_ditonton: 60, sub_masuk: 1, sub_keluar: 0 },
    { tanggal: '2026-12-28', views: 9, menit_ditonton: null, sub_masuk: 2, sub_keluar: null },
  ],
})
const buatan = (lain: object = {}): Widget => ({
  jenis: 'buatan',
  lebar: 3,
  judul: 'Hilang 7 hari',
  angka: 'sub_keluar',
  bentuk: 'angka',
  rentang: 7,
  ...lain,
})
const TIGA: Widget[] = [
  { jenis: 'pv', lebar: 3 },
  { jenis: 'tanya', lebar: 4 },
  { jenis: 'video', lebar: 12 },
]

type Jawaban = { status: number; isi: unknown }
const sukses = (data: unknown): Jawaban => ({ status: 200, isi: { data, meta } })
const gagal: Jawaban = { status: 500, isi: { kode: 'x', pesan: 'Server sibuk.' } }

let tersimpan: Widget[] | null
/** Isi GET /modul. */
let modul = modulSaya()
let diminta: string[]
let kiriman: unknown[]
/** Jawaban pengganti untuk satu "METODE /alamat". */
let ganti: Record<string, Jawaban | Promise<Jawaban>>

function jawab(metode: string, jalur: string, badan: string | undefined): Jawaban {
  const periode = /ringkasan\?periode=(\d+)$/.exec(jalur)?.[1]
  if (periode) return sukses(ringkasan(Number(periode)))
  if (jalur.includes('/video?'))
    return sukses({ items: [], halaman: 1, total_halaman: 0, total: 0 })
  if (jalur === '/susunan-widget') {
    if (metode === 'PUT') tersimpan = (JSON.parse(badan!) as { isi: Widget[] }).isi
    if (metode === 'DELETE') tersimpan = null
    return sukses({ isi: tersimpan })
  }
  if (jalur === '/saya') return sukses(orang)
  if (jalur === '/modul') return sukses(modul)
  if (jalur === '/kanal') return sukses([kanal])
  if (jalur === '/kalender/tertunggak') return sukses({ items: [], terpotong: false })
  if (jalur.startsWith('/kalender/bulan'))
    return sukses({ items: [], terpotong: false, momen: [], target: null })
  return gagal
}

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T03:00:00Z') })
  document.cookie = 'XSRF-TOKEN=uji'
  tersimpan = null
  modul = modulSaya()
  diminta = []
  kiriman = []
  ganti = {}
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const jalur = String(alamat).replace('/api', '')
    const kunci = `${pilihan?.method} ${jalur}`
    diminta.push(kunci)
    const badan = pilihan?.body as string | undefined
    if (badan) kiriman.push(JSON.parse(badan))
    const { status, isi } = await (ganti[kunci] ?? jawab(pilihan!.method!, jalur, badan))
    return new Response(JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
})
afterEach(() => {
  pilihDesain('sederhana')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function buka() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push('/')
  const halaman = mount(App, { attachTo: document.body, global: { plugins: [pinia, router] } })
  await flushPromises()
  await flushPromises()
  const tekan = async (pemilih: string) => {
    await halaman.get(pemilih).trigger('click')
    await flushPromises()
  }
  const aksi = (nama: string) => tekan(`[data-aksi="${nama}"]`)
  return { halaman, router, tekan, aksi }
}
type Halaman = Awaited<ReturnType<typeof buka>>['halaman']

const urutan = (halaman: Halaman) =>
  halaman.findAll('[data-kartu]').map((k) => k.attributes('data-kartu'))
const petak = (halaman: Halaman, jenis: string) => halaman.get(`.petak[data-kartu="${jenis}"]`)
const susunanDiminta = (metode: string) =>
  diminta.filter((d) => d === `${metode} /susunan-widget`).length
const rentangDiminta = (periode: number) =>
  diminta.filter((d) => d.endsWith(`ringkasan?periode=${periode}`)).length
const fokus = () => document.activeElement as HTMLElement

describe('bawaan', () => {
  it('tampil seperti tanpa pengaturan, dan Selesai tanpa ubahan tidak menyimpan apa pun', async () => {
    const { halaman, aksi } = await buka()
    const semula = urutan(halaman)
    expect(halaman.findAll('.baris-kartu').length).toBeGreaterThan(0)

    await aksi('atur-widget')
    expect(fokus().dataset.aksi).toBe('tambah-widget')
    await aksi('selesai-atur')

    expect(fokus().dataset.aksi).toBe('atur-widget')
    expect(urutan(halaman)).toEqual(semula)
    expect(halaman.findAll('.baris-kartu').length).toBeGreaterThan(0)
    expect(susunanDiminta('PUT') + susunanDiminta('DELETE')).toBe(0)
  })

  it.each(Object.keys(DESAIN) as Desain[])(
    '%s: daftar awal berisi kartu Beranda, ukurannya muat, dan barisnya penuh',
    (kunci) => {
      const daftar = susunanDatar(kunci)
      expect(daftar.map((w) => w.jenis).sort()).toEqual(
        ['pv', 'wt', 'sd', 'ts', 'hari', 'target', 'tanya', 'pita'].sort(),
      )
      let kolom = 0
      for (const { jenis, lebar } of daftar) {
        expect(LEBAR_WIDGET).toContain(lebar)
        expect(BAWAAN[jenis].lebar, jenis).toContain(lebar)
        if (kolom + lebar > 12) throw new Error(`${jenis} menyisakan lubang`)
        kolom = (kolom + lebar) % 12
      }
      expect(kolom).toBe(0)
    },
  )

  it('tetap tampil bila susunan gagal dimuat, tanpa bisa menimpa yang tersimpan', async () => {
    tersimpan = TIGA
    ganti['GET /susunan-widget'] = gagal
    const { halaman, aksi } = await buka()

    expect(urutan(halaman)).toContain('pita')
    expect(halaman.text()).toContain('Susunan widgetmu gagal dimuat.')
    expect(halaman.find('[data-aksi="atur-widget"]').exists()).toBe(false)

    ganti = {}
    await aksi('ulang-susunan')
    expect(urutan(halaman)).toEqual(['pv', 'tanya', 'video'])
    expect(halaman.find('[data-aksi="atur-widget"]').exists()).toBe(true)
  })
})

describe('atur', () => {
  beforeEach(() => (tersimpan = TIGA))

  it('memindah, mengubah ukuran, dan menghapus tanpa tetikus, lalu menyimpan', async () => {
    const { halaman, aksi } = await buka()
    await aksi('atur-widget')

    await petak(halaman, 'pv').get('[data-aksi="turun"]').trigger('click')
    await flushPromises()
    expect(urutan(halaman)).toEqual(['tanya', 'pv', 'video'])
    expect(fokus().getAttribute('aria-label')).toBe('Turunkan Penayangan')
    expect(halaman.get('[data-bagian="kabar-widget"]').text()).toBe(
      'Penayangan dipindah ke urutan 2 dari 3.',
    )

    await petak(halaman, 'video')
      .get('[data-aksi="geser-widget"]')
      .trigger('keydown', { key: 'ArrowUp' })
    await flushPromises()
    expect(urutan(halaman)).toEqual(['tanya', 'video', 'pv'])

    await petak(halaman, 'tanya').get('[data-aksi="naik"]').trigger('click')
    expect(urutan(halaman)).toEqual(['tanya', 'video', 'pv'])
    expect(halaman.get('[data-bagian="kabar-widget"]').text()).toContain('sudah paling atas')

    await petak(halaman, 'pv').get('select').setValue('6')
    await petak(halaman, 'tanya').get('[data-aksi="hapus-widget"]').trigger('click')
    await flushPromises()
    expect(fokus().getAttribute('aria-label')).toBe('Hapus Video')
    expect(kiriman).toEqual([])

    await aksi('selesai-atur')
    expect(kiriman).toEqual([
      {
        isi: [
          { jenis: 'video', lebar: 12 },
          { jenis: 'pv', lebar: 6 },
        ],
      },
    ])
    expect(halaman.find('.petak .alat').exists()).toBe(false)
    expect(urutan(halaman)).toEqual(['video', 'pv'])
  })

  it.each([
    ['pv', 2, ['tanya', 'video', 'pv']],
    ['video', 0, ['video', 'pv', 'tanya']],
    ['video', 1, ['pv', 'video', 'tanya']],
  ])('menggeser %s ke tempat %i', async (jenis, ke, hasil) => {
    const buat = vi.spyOn(Sortable, 'create')
    const { halaman, aksi } = await buka()
    await aksi('atur-widget')
    const { onStart, onEnd } = buat.mock.calls.at(-1)![1]!
    const item = petak(halaman, jenis).element as HTMLElement
    const from = item.parentElement!

    onStart!({ item, from } as unknown as Sortable.SortableEvent)
    // Sortable memindah elemennya sendiri sebelum melapor.
    const lain = [...from.children].filter((e) => e !== item)
    from.insertBefore(item, lain[ke] ?? null)
    onEnd!({ item, from, newDraggableIndex: ke } as unknown as Sortable.SortableEvent)
    await flushPromises()

    expect(urutan(halaman)).toEqual(hasil)
  })

  it('Batal membuang ubahan, dan ubahan yang belum disimpan menahan penutupan tab', async () => {
    const { halaman, aksi } = await buka()
    const tutupTab = () => {
      const peristiwa = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(peristiwa)
      return peristiwa.defaultPrevented
    }
    await aksi('atur-widget')
    expect(tutupTab()).toBe(false)
    await petak(halaman, 'pv').get('[data-aksi="hapus-widget"]').trigger('click')
    expect(tutupTab()).toBe(true)

    await aksi('batal-atur')
    expect(tutupTab()).toBe(false)
    expect(urutan(halaman)).toEqual(['pv', 'tanya', 'video'])
    expect(kiriman).toEqual([])
  })

  it('semua dihapus: tersimpan kosong, bukan kembali ke bawaan', async () => {
    tersimpan = [{ jenis: 'pv', lebar: 3 }]
    const { halaman, aksi } = await buka()
    await aksi('atur-widget')
    await aksi('hapus-widget')
    expect(fokus().dataset.aksi).toBe('tambah-widget')
    await aksi('selesai-atur')

    expect(kiriman).toEqual([{ isi: [] }])
    expect(urutan(halaman)).toEqual([])
    expect(halaman.text()).toContain('Belum ada widget di halaman ini.')
  })

  it('kembalikan: bawaan tampil lagi dan susunan dihapus di server saat Selesai', async () => {
    const { halaman, aksi } = await buka()
    await aksi('atur-widget')
    await aksi('kembalikan-widget')
    expect(urutan(halaman)).toHaveLength(8)
    expect(susunanDiminta('DELETE')).toBe(0)

    await aksi('selesai-atur')
    expect(susunanDiminta('DELETE')).toBe(1)
    expect(susunanDiminta('PUT')).toBe(0)
    expect(halaman.findAll('.baris-kartu').length).toBeGreaterThan(0)
  })

  it('simpan gagal: ada pesan, susunan di layar bertahan walau pindah halaman, bisa diulang', async () => {
    const { halaman, router, aksi } = await buka()
    await aksi('atur-widget')
    await petak(halaman, 'tanya').get('[data-aksi="hapus-widget"]').trigger('click')
    ganti['PUT /susunan-widget'] = gagal
    await aksi('selesai-atur')

    expect(halaman.get('main > [role="alert"]').text()).toContain('Server sibuk.')
    expect(urutan(halaman)).toEqual(['pv', 'video'])

    await router.push('/kalender')
    await flushPromises()
    await router.push('/')
    await flushPromises()
    await flushPromises()
    expect(urutan(halaman)).toEqual(['pv', 'video'])

    ganti = {}
    await aksi('selesai-atur')
    expect(halaman.find('main > [role="alert"]').exists()).toBe(false)
    expect(tersimpan?.map((w) => w.jenis)).toEqual(['pv', 'video'])
  })

  it('modul mati: widgetnya tersembunyi tetapi ikut tersimpan di tempatnya', async () => {
    tersimpan = [
      { jenis: 'pv', lebar: 3 },
      { jenis: 'hari', lebar: 4 },
      { jenis: 'video', lebar: 12 },
      { jenis: 'tanya', lebar: 4 },
    ]
    modul = modulSaya({ mati: ['rencana', 'tanya'] })
    const { halaman, aksi } = await buka()
    expect(urutan(halaman)).toEqual(['pv', 'video'])

    await aksi('atur-widget')
    expect(urutan(halaman)).toEqual(['pv', 'video'])
    await aksi('tambah-widget')
    expect(halaman.find('dialog').text()).not.toContain('Tanya soal kanalmu')
    await aksi('tutup-tambah')
    await petak(halaman, 'pv').get('[data-aksi="turun"]').trigger('click')
    await aksi('selesai-atur')

    expect(tersimpan.map((w) => w.jenis)).toEqual(['hari', 'video', 'pv', 'tanya'])
  })
})

describe('tambah', () => {
  beforeEach(() => (tersimpan = TIGA))

  it('memasang widget bawaan yang belum ada, sekali saja', async () => {
    const { halaman, tekan, aksi } = await buka()
    await aksi('atur-widget')
    await aksi('tambah-widget')
    expect(halaman.find('[data-tambah="pv"]').exists()).toBe(false)

    await tekan('[data-tambah="cwt"]')
    expect(halaman.find('[data-tambah="cwt"]').exists()).toBe(false)
    expect(halaman.get('dialog').element.contains(fokus())).toBe(true)
    await aksi('tutup-tambah')
    expect(fokus().dataset.aksi).toBe('tambah-widget')
    await aksi('selesai-atur')

    expect(kiriman).toEqual([{ isi: [...TIGA, { jenis: 'cwt', lebar: 6 }] }])
  })

  it('semua jenis tetap bisa dipasang di Beranda, termasuk kartu halaman Angka', async () => {
    tersimpan = []
    const { halaman, tekan, aksi } = await buka()
    await aksi('atur-widget')
    await aksi('tambah-widget')
    for (const jenis of Object.keys(BAWAAN)) await tekan(`[data-tambah="${jenis}"]`)
    await aksi('tutup-tambah')
    await aksi('selesai-atur')

    expect(tersimpan.map((w) => w.jenis)).toEqual(Object.keys(BAWAAN))
    expect(petak(halaman, 'cpv').find('figure').exists()).toBe(true)
  })

  it('membuat widget sendiri dengan pratinjau; yang dikirim hanya kunci yang dikenal', async () => {
    const { halaman, aksi } = await buka()
    await aksi('atur-widget')
    await aksi('tambah-widget')
    const pratinjau = () => halaman.get('[data-bagian="pratinjau"]').text()
    expect(pratinjau()).toContain('Subscriber hilang')
    expect(halaman.get('[data-bagian="pratinjau"] .nilai').text()).toBe('28')
    expect(rentangDiminta(28)).toBe(1)

    await halaman.get('#widget-rentang').setValue(7)
    await flushPromises()
    expect(halaman.get('[data-bagian="pratinjau"] .nilai').text()).toBe('7')

    await halaman.get('#widget-angka').setValue('views')
    expect(halaman.get<HTMLInputElement>('#widget-judul').element.value).toBe('Penayangan')
    await halaman.get('#widget-bentuk').setValue('tabel')
    expect(halaman.get<HTMLSelectElement>('#widget-ukuran').element.value).toBe('6')
    expect(halaman.findAll('[data-bagian="pratinjau"] tbody tr')).toHaveLength(7)

    await halaman.get('#widget-judul').setValue('   ')
    await halaman.get('dialog form').trigger('submit')
    expect(halaman.get('#widget-judul-galat').text()).toBe('Isi judul widget dulu.')
    expect(fokus().id).toBe('widget-judul')

    await halaman.get('#widget-judul').setValue(' <b>Tayang\tseminggu</b> ')
    await halaman.get('dialog form').trigger('submit')
    await flushPromises()
    expect(halaman.find('dialog').exists()).toBe(false)
    await aksi('selesai-atur')

    expect(kiriman).toEqual([
      {
        isi: [
          ...TIGA,
          {
            jenis: 'buatan',
            lebar: 6,
            judul: '<b>Tayang seminggu</b>',
            angka: 'views',
            bentuk: 'tabel',
            rentang: 7,
          },
        ],
      },
    ])
    expect(petak(halaman, 'buatan').get('h2').text()).toBe('<b>Tayang seminggu</b>')
    expect(rentangDiminta(7)).toBe(1)
  })

  it('berhenti di 24 widget', async () => {
    tersimpan = Array.from({ length: 24 }, (_, i) => buatan({ judul: `W${i}` }))
    const { halaman, aksi } = await buka()
    await aksi('atur-widget')
    await aksi('tambah-widget')

    expect(halaman.get('dialog [role="note"]').text()).toContain('Sudah 24 widget')
    expect(halaman.get('[data-aksi="buat-widget"]').attributes('disabled')).toBeDefined()
    expect(halaman.get('[data-tambah="pv"]').attributes('disabled')).toBeDefined()
  })
})

describe('widget buatan', () => {
  it('mengambil tiap rentang sekali, juga sesudah periode halaman diganti', async () => {
    tersimpan = [
      buatan(),
      buatan({ bentuk: 'batang', lebar: 6 }),
      buatan({ rentang: 90, angka: 'views' }),
      buatan({ rentang: 28, angka: 'menit_ditonton' }),
    ]
    const { halaman } = await buka()
    const nilai = () => halaman.findAll('.buatan .nilai').map((n) => n.text())
    expect([7, 28, 90].map(rentangDiminta)).toEqual([1, 1, 1])
    expect(nilai()).toEqual(['7', '9.000', '1 j 30 m'])

    // Periode dipilih di halaman Angka, dan berlaku juga di Beranda.
    await useDashboardStore().pilihPeriode(90)
    await flushPromises()
    expect(nilai()).toEqual(['7', '9.000', '1 j 30 m'])
    expect([7, 28].map(rentangDiminta)).toEqual([1, 1])
  })

  it.each(['angka', 'batang', 'tabel'])('%s: menyebut asal YouTube dan rentangnya', async (b) => {
    tersimpan = [buatan({ bentuk: b, lebar: 6 })]
    const { halaman } = await buka()
    const kartu = petak(halaman, 'buatan')

    expect(kartu.find('a[href="https://www.youtube.com"]').exists()).toBe(true)
    expect(kartu.text()).toContain(
      'Subscriber hilang, 7 hari, data sampai tanggal 28 Desember 2026.',
    )
    expect(kartu.findAll('h2').map((h) => h.text())).toEqual(['Hilang 7 hari'])
    if (b === 'tabel') expect(kartu.findAll('tbody tr').at(-1)!.text()).toBe('28 Des 2026-')
  })

  it('rentang yang gagal bisa diulang tanpa mengganggu kartu lain', async () => {
    tersimpan = [...TIGA, buatan()]
    ganti[`GET /kanal/${u(7)}/ringkasan?periode=7`] = gagal
    const { halaman, aksi } = await buka()
    expect(petak(halaman, 'buatan').text()).toContain('Server sibuk.')
    expect(petak(halaman, 'pv').text()).toContain('2.800')
    expect(rentangDiminta(7)).toBe(1)

    ganti = {}
    await aksi('ulang-rentang')
    expect(petak(halaman, 'buatan').get('.nilai').text()).toBe('7')
  })
})

describe('ganti akun', () => {
  it('membuang susunan, draf, angka, dan jawaban simpan yang masih ditunggu', async () => {
    tersimpan = [...TIGA, buatan()]
    const { halaman, aksi } = await buka()
    const susunan = useSusunanStore()
    await aksi('atur-widget')
    await petak(halaman, 'pv').get('[data-aksi="hapus-widget"]').trigger('click')
    let lepas: (jawaban: Jawaban) => void = () => {}
    ganti['PUT /susunan-widget'] = new Promise((selesai) => (lepas = selesai))
    await aksi('selesai-atur')
    expect(susunan.menyimpan).toBe(true)

    useAkunStore().pengguna = null
    await flushPromises()
    expect(susunan.bagian.isi).toBeNull()
    expect(susunan.daftar).toBeNull()
    expect(susunan.mengatur).toBe(false)

    lepas(sukses({ isi: TIGA }))
    await flushPromises()
    expect(susunan.bagian.isi).toBeNull()
    expect(susunan.daftar).toBeNull()
  })
})
