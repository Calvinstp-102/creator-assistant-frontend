import { modulSaya, u } from './'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { useAkunStore } from '../modules/akun/stores/akun'
import { useChatStore } from '../modules/tanya/stores/chat'
import { useEpisodeStore } from '../modules/episode/stores/episode'
import { useIdeStore } from '../modules/episode/stores/ide'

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
const halamanDari = (items: unknown[]) =>
  data(
    { items, halaman: 1, total_halaman: 1, total: items.length },
    items.length ? 'cukup' : 'kosong',
  )
const bankIde = (items: unknown[], aktif: number, arsip = 0, halaman = 1, total_halaman = 1) =>
  data(
    { items, halaman, total_halaman, total: items.length, jumlah: { aktif, arsip } },
    aktif + arsip ? 'cukup' : 'kosong',
  )
const gagal: Jawaban = [500, { kode: 'x', pesan: 'Server sibuk.' }]

const ide = (id: number, judul: string, isi: object = {}) => ({
  id: u(id),
  judul,
  catatan: null,
  status: 'aktif',
  disentuh_pada: '2026-12-01T03:00:00+00:00',
  ...isi,
})
const item = (id: number, judul: string, isi: object = {}) => ({
  id: u(id),
  judul,
  jadwal_pada: '2027-01-10',
  status: 'dijadwalkan',
  terbit_pada: null,
  video_id: null,
  tahap: [],
  ...isi,
})
const tahap = (nama: string, isi: object = {}) => ({
  tahap: nama,
  tenggat: '2027-01-03',
  selesai_pada: null,
  daftar_periksa: [{ teks: 'Cari bahan', selesai: false }],
  ...isi,
})
const terbit = { status: 'terbit', terbit_pada: '2026-12-20' }

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
    'GET /kalender/tertunggak': data({ items: [], terpotong: false }),
    'GET /notifikasi?halaman=1': data(
      { items: [], halaman: 1, total_halaman: 1, total: 0, belum_dibaca: 0 },
      'kosong',
    ),
    'GET /ide?status=aktif&halaman=1': bankIde(
      [ide(7, 'Sambal bawang', { catatan: 'Pakai cobek' })],
      1,
    ),
    'GET /kalender?halaman=1': halamanDari([item(4, 'Episode sambal'), item(5, 'Episode soto')]),
    'GET /kalender/bulan?bulan=2027-01': data(
      { items: [], terpotong: false, momen: [], target: null },
      'kosong',
    ),
    'GET /kalender/bulan?bulan=2026-12': data(
      { items: [], terpotong: false, momen: [], target: null },
      'kosong',
    ),
    'GET /kalender/bulan?bulan=2027-02': data(
      { items: [], terpotong: false, momen: [], target: null },
      'kosong',
    ),
    [`GET /kalender/${u(4)}`]: data(item(4, 'Episode sambal')),
    [`GET /kalender/${u(5)}`]: data(item(5, 'Episode soto')),
    [`GET /kalender/${u(4)}/tahap`]: data({ items: [] }),
    [`GET /kalender/${u(5)}/tahap`]: data({ items: [] }),
    ...lain,
  }
  const minta: string[] = []
  const kiriman: Record<string, unknown> = {}
  const tahan = new Map<string, Promise<void>>()
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    minta.push(kunci)
    if (kunci === 'GET /csrf') return new Response(null, { status: 204 })
    if (typeof pilihan?.body === 'string') kiriman[kunci] = JSON.parse(pilihan.body)
    const [status, isi] = rute[kunci] ?? gagal
    await tahan.get(kunci)
    return new Response(status === 204 ? null : JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  return { rute, minta, kiriman, tahan }
}

async function buka(alamat: string) {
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
  const kirim = async (pemilih: string) => {
    await halaman.get(pemilih).trigger('submit')
    await flushPromises()
  }
  return { halaman, router, klik, kirim }
}

const detail = (urutan: number) => `[aria-labelledby="judul-daftar"] li:nth-child(${urutan})`
/** Kembali ke Kalender: tautan di kepala episode, lalu sub menunya. */
const keJadwal = ['.balik', 'header nav a[href="/kalender"]']
/** Kelompok menu yang ditandai, lalu halamannya. */
const menuKini = (halaman: Awaited<ReturnType<typeof buka>>['halaman']) =>
  halaman.findAll('header nav [aria-current]').map((m) => m.text())

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T03:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('halaman ide', () => {
  it('menambah, mengarsipkan, dan menghapus sesudah konfirmasi', async () => {
    const { minta, kiriman } = server({
      'POST /ide': [201, { data: ide(8, 'Baru'), meta }],
      [`PATCH /ide/${u(7)}`]: data(ide(7, 'Sambal bawang', { status: 'arsip' })),
      [`DELETE /ide/${u(7)}`]: [204],
    })
    const { halaman, klik, kirim } = await buka('/ide')
    expect(menuKini(halaman)).toEqual(['Episode', 'Ide tersimpan'])

    await halaman.get('[name="judul"]').setValue('Baru')
    await kirim('form')
    expect(kiriman['POST /ide']).toEqual({ judul: 'Baru', catatan: null })

    await klik('[data-aksi="arsip"]')
    expect(kiriman[`PATCH /ide/${u(7)}`]).toEqual({ status: 'arsip' })

    await klik('[data-aksi="hapus"]')
    expect(minta).not.toContain(`DELETE /ide/${u(7)}`)
    await klik('[data-aksi="ya"]')
    expect(minta).toContain(`DELETE /ide/${u(7)}`)
  })

  it('memisahkan arsip, mengaktifkan lagi, dan mengubah', async () => {
    const lama = ide(9, 'Soto lama', { status: 'arsip' })
    const { kiriman } = server({
      'GET /ide?status=aktif&halaman=1': bankIde([ide(7, 'Sambal bawang')], 1, 1),
      'GET /ide?status=arsip&halaman=1': bankIde([lama], 1, 1),
      [`PATCH /ide/${u(9)}`]: data(lama),
      [`PATCH /ide/${u(7)}`]: data(ide(7, 'Sambal matah')),
    })
    const { halaman, klik, kirim } = await buka('/ide')
    expect(halaman.text()).toContain('Aktif (1)')
    expect(halaman.text()).not.toContain('Soto lama')

    await klik('[data-aksi="ubah"]')
    await halaman.get('[name="judul"]').setValue('Sambal matah')
    await kirim('form')
    expect(kiriman[`PATCH /ide/${u(7)}`]).toEqual({ judul: 'Sambal matah', catatan: null })

    await klik('[data-aksi="tab-arsip"]')
    expect(halaman.text()).toContain('Soto lama')
    await klik('[data-aksi="aktifkan"]')
    expect(kiriman[`PATCH /ide/${u(9)}`]).toEqual({ status: 'aktif' })
  })

  it('menampilkan kosong dan gagal yang bisa dicoba lagi', async () => {
    const { rute } = server({ 'GET /ide?status=aktif&halaman=1': gagal })
    const { halaman, klik } = await buka('/ide')
    expect(halaman.text()).toContain('Server sibuk.')

    rute['GET /ide?status=aktif&halaman=1'] = bankIde([], 0)
    await klik('[data-aksi="ulang"]')
    expect(halaman.text()).toContain('Bank ide kosong')
  })

  it('menampilkan jumlah dari server di semua halaman, dan mundur bila halaman habis', async () => {
    const { rute, minta } = server({
      'GET /ide?status=aktif&halaman=1': bankIde([ide(7, 'Sambal bawang')], 26, 3, 1, 2),
      'GET /ide?status=aktif&halaman=2': bankIde([ide(8, 'Soto')], 26, 3, 2, 2),
      'GET /ide?status=arsip&halaman=1': gagal,
      [`PATCH /ide/${u(8)}`]: data(ide(8, 'Soto', { status: 'arsip' })),
    })
    const { halaman, klik } = await buka('/ide')
    expect(halaman.text()).toContain('Aktif (26)')
    expect(halaman.text()).toContain('Arsip (3)')

    await klik('.ide [data-aksi="berikutnya"]')
    rute['GET /ide?status=aktif&halaman=1'] = bankIde([ide(7, 'Sambal bawang')], 25, 4)
    minta.length = 0
    await klik('[data-aksi="arsip"]')
    expect(minta).toContain('GET /ide?status=aktif&halaman=1')
    expect(halaman.text()).toContain('Aktif (25)')

    await klik('[data-aksi="tab-arsip"]')
    expect(halaman.text()).toContain('Server sibuk.')
    expect(halaman.text()).not.toContain('Sambal bawang')
    await klik('[data-aksi="tab-aktif"]')
    expect(halaman.text()).toContain('Sambal bawang')
  })

  it('menjadikan episode sekali saja meski ditekan dua kali', async () => {
    const kunci = `POST /ide/${u(7)}/jadikan-episode`
    const { minta, kiriman, tahan } = server({ [kunci]: [201, { data: item(9, 'x'), meta }] })
    const { halaman, klik } = await buka('/ide')
    await klik('[data-aksi="jadikan"]')
    await halaman.get('[name="jadwal"]').setValue('2027-01-05')
    let lepas = () => {}
    tahan.set(kunci, new Promise<void>((r) => (lepas = r)))

    const form = halaman.get('dialog form')
    await form.trigger('submit')
    await form.trigger('submit')
    lepas()
    await flushPromises()

    expect(minta.filter((m) => m === kunci)).toHaveLength(1)
    expect(kiriman[kunci]).toEqual({ jadwal_pada: '2027-01-05' })
    expect(halaman.text()).toContain('Episode dibuat.')
  })

  it('mengisi kotak chat tanpa mengirim, dan baru mengirim saat ditekan', async () => {
    const pesan = (id: number, peran: string) => ({
      id: u(id),
      peran,
      isi: 'x',
      ditolak: false,
      data_mentah: null,
      dibuat_pada: meta.data_sampai,
    })
    const kuota = {
      harian: { terpakai: 0, batas: 10 },
      bulanan: { terpakai: 0, batas: 100 },
      tersedia: true,
    }
    const { minta, kiriman } = server({
      'GET /percakapan?halaman=1': halamanDari([]),
      'GET /kuota': data(kuota),
      'POST /percakapan': [
        201,
        { data: { id: u(3), judul: null, diperbarui_pada: meta.data_sampai }, meta },
      ],
      [`GET /percakapan/${u(3)}/pesan`]: data({ items: [] }, 'kosong'),
      [`POST /percakapan/${u(3)}/pesan`]: [
        201,
        { data: { pertanyaan: pesan(1, 'pengguna'), jawaban: pesan(2, 'asisten'), kuota }, meta },
      ],
    })
    const { halaman, router, klik, kirim } = await buka('/ide')

    await klik('[data-aksi="bahas"]')

    expect(router.currentRoute.value.path).toBe('/chat')
    const kotak = halaman.get('textarea').element as HTMLTextAreaElement
    expect(kotak.value).toContain('Sambal bawang')
    expect(kotak.value).toContain('Pakai cobek')
    expect(minta.filter((m) => m.startsWith('POST'))).toEqual([])

    const isi = kotak.value
    await kirim('form')
    expect(kiriman[`POST /percakapan/${u(3)}/pesan`]).toEqual({ isi })
    expect(useChatStore().titipan).toBe('')
  })

  it('mengosongkan saat ganti akun', async () => {
    server()
    await buka('/ide')
    useAkunStore().pengguna = null
    await flushPromises()
    expect(useIdeStore().daftar.isi).toBeNull()
  })
})

describe('detail episode', () => {
  it('menyiapkan persiapan lalu menandai dan mengubah daftar periksa', async () => {
    const { rute, kiriman } = server({
      [`POST /kalender/${u(4)}/tahap`]: data({ items: [tahap('riset')] }),
      [`PATCH /kalender/${u(4)}/tahap/riset`]: data(tahap('riset')),
    })
    const { halaman, klik, kirim } = await buka('/kalender')
    await klik(`${detail(1)} [data-aksi="detail"]`)
    expect(halaman.text()).toContain('Belum ada persiapan.')

    rute[`GET /kalender/${u(4)}/tahap`] = data({ items: [tahap('riset')] })
    await klik('[data-aksi="siapkan"]')
    expect(halaman.text()).toContain('Tenggat: 3 Januari 2027.')
    expect(halaman.find('[data-aksi="siapkan"]').exists()).toBe(false)

    const kunci = `PATCH /kalender/${u(4)}/tahap/riset`
    await klik('[data-aksi="selesai"]')
    expect(kiriman[kunci]).toEqual({ selesai: true })

    await halaman.get('[data-aksi="butir"]').setValue(true)
    await flushPromises()
    expect(kiriman[kunci]).toEqual({ daftar_periksa: [{ teks: 'Cari bahan', selesai: true }] })

    await halaman.get('[name="butir"]').setValue('Catat harga')
    await kirim('[data-form="butir"]')
    expect(kiriman[kunci]).toEqual({
      daftar_periksa: [
        { teks: 'Cari bahan', selesai: false },
        { teks: 'Catat harga', selesai: false },
      ],
    })

    expect(halaman.find('[data-aksi="hapus-butir"]').exists()).toBe(false)
    await klik('[data-aksi="mode-ubah"]')
    await klik('[data-aksi="hapus-butir"]')
    expect(kiriman[kunci]).toEqual({ daftar_periksa: [] })

    await halaman.get('[name="tenggat"]').setValue('2027-01-02')
    await kirim('[data-form="tenggat"]')
    expect(kiriman[kunci]).toEqual({ tenggat: '2027-01-02' })
  })

  it('tidak menawarkan persiapan tanpa jadwal, dan centang batal bila gagal', async () => {
    server({
      [`GET /kalender/${u(4)}`]: data(item(4, 'Tanpa jadwal', { jadwal_pada: null })),
      'GET /kalender?halaman=1': halamanDari([
        item(4, 'Tanpa jadwal', { jadwal_pada: null }),
        item(5, 'Gagal simpan'),
      ]),
      [`GET /kalender/${u(5)}/tahap`]: data({ items: [tahap('riset')] }),
    })
    const { halaman, klik } = await buka('/kalender')

    await klik('[data-aksi="belum-berjadwal"]')
    expect(halaman.find('[data-aksi="siapkan"]').exists()).toBe(false)

    for (const pemilih of keJadwal) await klik(pemilih)
    await klik(`${detail(1)} [data-aksi="detail"]`)
    const centang = halaman.get('[data-aksi="butir"]')
    await centang.setValue(true)
    await flushPromises()
    expect(halaman.text()).toContain('Server sibuk.')
    expect((centang.element as HTMLInputElement).checked).toBe(false)
  })

  it('tidak membiarkan jawaban lambat episode lama menimpa yang dibuka', async () => {
    const { tahan } = server({ [`GET /kalender/${u(4)}/tahap`]: data({ items: [tahap('riset')] }) })
    let lepas = () => {}
    tahan.set(`GET /kalender/${u(4)}/tahap`, new Promise<void>((r) => (lepas = r)))
    const { halaman, klik } = await buka('/kalender')

    await klik(`${detail(1)} [data-aksi="detail"]`)
    for (const pemilih of keJadwal) await klik(pemilih)
    await klik(`${detail(2)} [data-aksi="detail"]`)
    lepas()
    await flushPromises()

    expect(halaman.get('#judul-episode').text()).toContain('Episode soto')
    expect(useEpisodeStore().tahap.isi?.data.items).toEqual([])
  })

  it('memilih video berhalaman dan menampilkan angka, "-" untuk yang kosong', async () => {
    const video = {
      id: u(30),
      judul: 'Video sambal',
      thumbnail: 'https://i.ytimg.com/vi/a/mqdefault.jpg',
      tautan: 'https://www.youtube.com/watch?v=a',
      terbit_pada: '2026-12-20T03:00:00+00:00',
      durasi: null,
      views: null,
      menit_ditonton: null,
      sub_masuk: null,
    }
    const halamanVideo = (nomor: number): Jawaban => [
      200,
      {
        data: { items: [video], halaman: nomor, total_halaman: 2, total: 2 },
        meta: { data_sampai: '2026-12-28', kecukupan: 'cukup' },
      },
    ]
    const angkaIsi = (isi: object): Jawaban => [
      200,
      { data: isi, meta: { data_sampai: '2026-12-28', kecukupan: 'tipis' } },
    ]
    const alamat = (nomor: number) =>
      `GET /kanal/${u(2)}/video?periode=28&urut=terbit_pada&halaman=${nomor}`
    const { rute, kiriman } = server({
      'GET /kalender?halaman=1': halamanDari([item(4, 'Episode sambal', terbit)]),
      [`GET /kalender/${u(4)}`]: data(item(4, 'Episode sambal', terbit)),
      [`GET /kalender/${u(4)}/angka`]: angkaIsi({ video: null, hari1: null, hari7: null }),
      'GET /kanal': data([
        {
          id: u(2),
          judul: 'Dapur',
          status: 'aktif',
          status_sebab: null,
          terputus_pada: null,
          dihapus_pada: null,
          data_sampai: '2026-12-28',
          direkam_pada: null,
          rekam_gagal: null,
          video_gagal: null,
        },
      ]),
      [alamat(1)]: halamanVideo(1),
      [alamat(2)]: halamanVideo(2),
      [`PATCH /kalender/${u(4)}`]: data(item(4, 'Episode sambal', { ...terbit, video_id: u(30) })),
    })
    const { halaman, klik } = await buka('/kalender')
    await klik(`${detail(1)} [data-aksi="detail"]`)
    expect(halaman.text()).toContain('Belum ada video dipilih.')

    await klik('[data-aksi="pilih-video"]')
    await klik('.sesudah [data-aksi="berikutnya"]')
    expect(halaman.get('.sesudah nav').text()).toContain('Halaman 2 dari 2')
    const pilihan = halaman.get('.sesudah li')
    expect(pilihan.get('a').attributes('href')).toBe('https://www.youtube.com/watch?v=a')
    expect(pilihan.get('img').attributes('src')).toBe('https://i.ytimg.com/vi/a/mqdefault.jpg')
    // Gambar membuka YouTube, tidak memilih video.
    await pilihan.get('a').trigger('click')
    expect(kiriman[`PATCH /kalender/${u(4)}`]).toBeUndefined()

    rute[`GET /kalender/${u(4)}/angka`] = angkaIsi({
      video: {
        id: u(30),
        judul: 'Video sambal',
        thumbnail: null,
        tautan: 'https://www.youtube.com/watch?v=b',
      },
      hari1: { tanggal: '2026-12-20', views: 1500, menit_ditonton: 0, sub_masuk: null },
      hari7: null,
    })
    await klik('[data-aksi="video"]')

    expect(kiriman[`PATCH /kalender/${u(4)}`]).toEqual({ video_id: u(30) })
    expect(halaman.get('.terpilih a').attributes('href')).toBe('https://www.youtube.com/watch?v=b')
    expect(halaman.find('.terpilih img').exists()).toBe(false)
    const tabel = halaman.get('.sesudah table')
    expect(tabel.findAll('thead th').map((t) => t.text())).toEqual([
      'Angka',
      'Hari ke-1 20 Des',
      'Hari ke-7',
    ])
    expect(tabel.findAll('tbody td').map((t) => t.text())).toEqual([
      '1.500',
      '-',
      '0 j 0 m',
      '-',
      '-',
      '-',
    ])
    expect(tabel.text()).toContain('Angka hari itu saja')
    expect(tabel.text()).not.toContain('%')
  })

  it('menampilkan tidak ditemukan untuk 404, dan gagal muat bisa dicoba lagi', async () => {
    const tiada: Jawaban = [404, { kode: 'tidak_ditemukan', pesan: 'Tidak ditemukan.' }]
    const { rute } = server({ [`GET /kalender/${u(999)}`]: tiada })
    const hilang = await buka(`/episode/${u(999)}`)
    expect(hilang.halaman.text()).toContain('Episode tidak ditemukan')
    hilang.halaman.unmount()

    const benar = rute[`GET /kalender/${u(4)}`]!
    rute[`GET /kalender/${u(4)}`] = gagal
    const { halaman, klik } = await buka(`/episode/${u(4)}`)
    expect(halaman.get('[role="alert"]').text()).toBe('Server sibuk.')

    rute[`GET /kalender/${u(4)}`] = benar
    await klik('[data-aksi="ulang-episode"]')
    expect(halaman.get('#judul-episode').text()).toBe('Episode sambal')
  })

  it('membuka tanpa menelusuri daftar, berpindah tab, lalu menghapus', async () => {
    const { kiriman, minta } = server({ [`DELETE /kalender/${u(5)}`]: [204] })
    const { halaman, router, klik } = await buka(`/episode/${u(5)}`)
    expect(minta.filter((m) => m.startsWith('GET /kalender?'))).toEqual([])
    expect(halaman.get('#judul-episode').text()).toBe('Episode soto')
    expect(menuKini(halaman)).toEqual(['Episode', 'Daftar episode'])
    await klik('[data-tab="paket"]')
    expect(router.currentRoute.value.query).toEqual({ tab: 'paket' })
    expect(halaman.get('[data-tab="paket"]').attributes('aria-current')).toBe('step')

    await klik('[data-aksi="hapus-episode"]')
    expect(kiriman).toEqual({})
    await klik('[data-aksi="ya"]')
    expect(router.currentRoute.value.path).toBe('/kalender')
    expect(document.activeElement?.id).toBe('judul-papan')
  })

  it('tidak membawa dialog hapus ke episode lain, dan tidak menarik dari sana', async () => {
    const { minta, tahan } = server({ [`DELETE /kalender/${u(4)}`]: [204] })
    const { halaman, router, klik } = await buka(`/episode/${u(4)}`)

    await klik('[data-aksi="hapus-episode"]')
    await router.push(`/episode/${u(5)}`)
    await flushPromises()
    expect(halaman.find('dialog').exists()).toBe(false)

    await router.push(`/episode/${u(4)}`)
    await flushPromises()
    let lepas = () => {}
    tahan.set(`DELETE /kalender/${u(4)}`, new Promise<void>((r) => (lepas = r)))
    await klik('[data-aksi="hapus-episode"]')
    await klik('[data-aksi="ya"]')
    await router.push(`/episode/${u(5)}`)
    await flushPromises()
    await klik('[data-aksi="hapus-episode"]')
    expect(halaman.get('[data-aksi="ya"]').attributes('disabled')).toBeUndefined()

    lepas()
    await flushPromises()
    expect(minta).toContain(`DELETE /kalender/${u(4)}`)
    expect(router.currentRoute.value.path).toBe(`/episode/${u(5)}`)
    expect(halaman.get('#judul-episode').text()).toBe('Episode soto')
    expect(halaman.find('dialog').exists()).toBe(true)
  })

  it('terbuka dari papan tanpa menghilangkan ubah, kosong saat ganti akun', async () => {
    server({
      'GET /kalender/bulan?bulan=2027-01': data(
        { items: [], terpotong: false, momen: [], target: null },
        'kosong',
      ),
      'GET /kalender/bulan?bulan=2026-12': data({
        items: [item(4, 'Episode sambal', { jadwal_pada: '2026-12-31' })],
        terpotong: false,
        momen: [],
        target: null,
      }),
    })
    const { halaman, klik } = await buka('/kalender')
    await klik(`[data-item="${u(4)}"]`)

    expect(halaman.get('#judul-episode').text()).toContain('Episode sambal')
    await klik('[data-aksi="ubah-jadwal"]')
    expect(halaman.get('dialog h2').text()).toBe('Ubah episode')

    useAkunStore().pengguna = null
    await flushPromises()
    expect(useEpisodeStore().item).toBeNull()
  })
})

describe('notifikasi baru', () => {
  it('menampilkan tahap bertenggat dan ide lama', async () => {
    const notifikasi = (id: number, jenis: string, isi: object) => ({
      id: u(id),
      jenis,
      data: isi,
      dibaca_pada: null,
      dibuat_pada: meta.data_sampai,
    })
    server({
      'GET /notifikasi?halaman=1': data({
        items: [
          notifikasi(1, 'tahap_tenggat', {
            kalender_item_id: u(4),
            judul: 'Sambal',
            tahap: 'klip',
            tenggat: '2027-01-03',
          }),
          notifikasi(2, 'ide_lama', { ide_id: u(7), judul: 'Soto', hari: 30 }),
        ],
        halaman: 1,
        total_halaman: 1,
        total: 2,
        belum_dibaca: 2,
      }),
    })
    const { halaman } = await buka('/notifikasi')

    expect(halaman.text()).toContain(
      'Tahap Potong klip untuk episode "Sambal" bertenggat 3 Januari 2027.',
    )
    expect(halaman.text()).toContain('Ide "Soto" sudah 30 hari tidak disentuh.')
    expect(halaman.findAll('main li a').map((a) => a.attributes('href'))).toEqual([
      `/episode/${u(4)}`,
      '/ide',
    ])
  })

  it('tetap tampil bila yang dirujuk sudah dihapus, tanpa tautan rusak', async () => {
    const notifikasi = (id: number, jenis: string, isi: object) => ({
      id: u(id),
      jenis,
      data: isi,
      dibaca_pada: null,
      dibuat_pada: meta.data_sampai,
    })
    server({
      'GET /notifikasi?halaman=1': data({
        items: [
          notifikasi(1, 'jadwal_dekat', {
            kalender_item_id: null,
            judul: 'Sambal',
            jadwal_pada: '2027-01-03',
            sisa_hari: 2,
          }),
          notifikasi(2, 'tahap_tenggat', {
            kalender_item_id: null,
            judul: 'Soto',
            tahap: 'klip',
            tenggat: '2027-01-03',
          }),
          notifikasi(3, 'ide_lama', { ide_id: null, judul: 'Rawon', hari: 30 }),
          notifikasi(4, 'laporan_siap', { laporan_id: null, minggu: '2026-12-21' }),
        ],
        halaman: 1,
        total_halaman: 1,
        total: 4,
        belum_dibaca: 4,
      }),
    })
    const { halaman } = await buka('/notifikasi')

    expect(halaman.findAll('main li a').map((a) => a.attributes('href'))).toEqual([
      '/kalender',
      '/kalender',
      '/ide',
      '/laporan',
    ])
    expect(halaman.text()).toContain('Ide "Rawon" sudah 30 hari tidak disentuh.')
  })
})

describe('id di alamat halaman', () => {
  it.each(['/episode/4', `/episode/${u(4)}x`])(
    '%s bukan uuid: tidak ditemukan tanpa meminta server',
    async (alamat) => {
      const { minta } = server()
      const { halaman } = await buka(alamat)
      expect(halaman.text()).toContain('Episode tidak ditemukan')
      expect(minta.filter((m) => m.startsWith('GET /kalender/'))).toEqual([])
    },
  )

  it('alamat lama ?episode= berisi angka tetap di Jadwal', async () => {
    server()
    const { router } = await buka('/kalender?episode=4')
    expect(router.currentRoute.value.path).toBe('/kalender')
  })
})
