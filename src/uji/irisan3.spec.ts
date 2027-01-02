import { modulSaya, u } from './'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { useAkunStore } from '../modules/akun/stores/akun'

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

type Jawaban = [number, object?]
const data = (isi: unknown, kecukupan = 'cukup'): Jawaban => [
  200,
  { data: isi, meta: { ...meta, kecukupan } },
]
const halamanIsi = (items: unknown[], lain: object = {}) => ({
  items,
  halaman: 1,
  total_halaman: 1,
  total: items.length,
  ...lain,
})
const gagal: Jawaban = [500, { kode: 'x', pesan: 'Server sibuk.' }]

const laporan = {
  id: u(1),
  kanal_id: u(7),
  minggu: '2026-12-14',
  sampai: '2026-12-20',
  minggu_ini: { views: 1200, menit_ditonton: 90, sub_masuk: 0, sub_keluar: null },
  minggu_lalu: { views: 1000, menit_ditonton: null, sub_masuk: 5, sub_keluar: 1 },
  video_terbit: [
    {
      id: u(3),
      judul: null,
      thumbnail: 'https://i.ytimg.com/vi/a/mqdefault.jpg',
      tautan: 'https://www.youtube.com/watch?v=a',
      terbit_pada: null,
    },
  ],
  narasi: 'Satu video terbit.',
  narasi_dari_ai: true,
  terkirim_pada: null,
}
const arsip = (items: unknown[], kecukupan = 'cukup'): Jawaban => [
  200,
  { data: halamanIsi(items), meta: { data_sampai: items.length ? '2026-12-20' : null, kecukupan } },
]

const belum = (id: number, jenis: string, isi: object) => ({
  id: u(id),
  jenis,
  data: isi,
  dibaca_pada: null,
  dibuat_pada: '2026-12-29T03:00:00+00:00',
})
const daftarNotifikasi = (items: unknown[], belum_dibaca: number) =>
  data(halamanIsi(items, { belum_dibaca }), items.length ? 'cukup' : 'kosong')

const episode = {
  id: u(4),
  judul: 'Episode sambal',
  jadwal_pada: '2026-12-31',
  status: 'dijadwalkan',
  terbit_pada: null,
  video_id: null,
  tahap: [],
}
const setelan = {
  hari_tanpa_upload: 14,
  email_laporan: true,
  email_pengingat: true,
  email_kanal_terputus: false,
  target_jumlah: null,
  target_periode: 'minggu',
  ingatkan_momen: true,
}

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
    'GET /kalender/tertunggak': data({ items: [], terpotong: false }),
    'GET /kanal': data([]),
    'GET /notifikasi?halaman=1': daftarNotifikasi([], 0),
    'GET /laporan?halaman=1': arsip([laporan]),
    'GET /kalender?halaman=1': data(halamanIsi([episode])),
    'GET /pengaturan': data(setelan),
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
    ...lain,
  }
  const kirim: { kunci: string; isi: unknown }[] = []
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    if (pilihan?.method !== 'GET') {
      kirim.push({ kunci, isi: pilihan?.body ? JSON.parse(String(pilihan.body)) : undefined })
    }
    if (kunci === 'GET /csrf') return new Response(null, { status: 204 })
    const [status, isi] = rute[kunci] ?? gagal
    return new Response(status === 204 ? null : JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  // Permintaan GET /csrf tidak dicatat.
  return { rute, kirim }
}

async function buka(alamat: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { halaman, router }
}

// Bulan yang dibuka kalender mengikuti tanggal hari ini.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('laporan', () => {
  it('menyandingkan dua minggu tanpa selisih, dengan tanggal data apa adanya', async () => {
    server()
    const { halaman } = await buka('/laporan')

    expect(halaman.get('h2').text()).toBe('14 sampai 20 Desember 2026')
    expect(halaman.findAll('tbody tr').map((b) => b.findAll('td').map((s) => s.text()))).toEqual([
      ['1.200', '1.000'],
      ['1 j 30 m', '-'],
      ['0', '5'],
      ['-', '1'],
    ])
    expect(halaman.text()).not.toContain('%')
    expect(halaman.text()).toContain('Satu video terbit.')
    expect(halaman.text()).toContain('Ditulis AI')
  })

  it('menampilkan gambar mini bertaut pada video terbit', async () => {
    server()
    const { halaman } = await buka('/laporan')
    const butir = halaman.get('.terbit li')

    expect(butir.get('a').attributes('href')).toBe('https://www.youtube.com/watch?v=a')
    expect(butir.get('img').attributes('src')).toBe('https://i.ytimg.com/vi/a/mqdefault.jpg')
    expect(butir.text()).toBe('- (-)')
  })

  it('menyembunyikan narasi null dan memberi "-" bila minggu lalu tidak ada', async () => {
    server({
      'GET /laporan?halaman=1': arsip([{ ...laporan, narasi: null, minggu_lalu: null }]),
    })
    const { halaman } = await buka('/laporan')

    expect(halaman.text()).not.toContain('Ditulis AI')
    expect(halaman.text()).not.toContain('Catatan')
    expect(halaman.findAll('tbody td:last-child').map((s) => s.text())).toEqual([
      '-',
      '-',
      '-',
      '-',
    ])
  })

  it('menampilkan kosong', async () => {
    server({ 'GET /laporan?halaman=1': arsip([], 'kosong') })
    const { halaman } = await buka('/laporan')

    expect(halaman.text()).toContain('Belum ada laporan.')
  })

  it.each(['laporan', 'notifikasi', 'kalender', 'pengaturan'])(
    'menampilkan gagal di halaman %s dan bisa mencoba lagi',
    async (nama) => {
      const kunci = nama === 'pengaturan' ? 'GET /pengaturan' : `GET /${nama}?halaman=1`
      const { rute } = server()
      const benar = rute[kunci]!
      rute[kunci] = gagal
      const { halaman } = await buka(`/${nama}`)
      expect(halaman.get('[role="alert"]').text()).toBe('Server sibuk.')

      rute[kunci] = benar
      await halaman.get('[data-aksi="ulang"]').trigger('click')
      await flushPromises()
      expect(halaman.find('[role="alert"]').exists()).toBe(false)
    },
  )
})

describe('notifikasi', () => {
  const items = [
    belum(1, 'laporan_siap', { laporan_id: u(1), minggu: '2026-12-14' }),
    belum(2, 'lama_tidak_upload', { hari: 15, terakhir_terbit: '2026-12-15' }),
    belum(3, 'kanal_terputus', { dihapus_pada: '2027-01-05T20:00:00+00:00' }),
  ]

  it('merangkai teks, menandai dibaca, dan memperbarui jumlah di menu', async () => {
    const { rute, kirim } = server({
      'GET /notifikasi?halaman=1': daftarNotifikasi(items, 3),
      [`POST /notifikasi/${u(1)}/baca`]: [204],
    })
    const { halaman } = await buka('/notifikasi')

    expect(halaman.text()).toContain('untuk minggu mulai 14 Desember 2026.')
    expect(halaman.text()).toContain('Sudah 15 hari sejak episode terakhir terbit (15 Desember')
    expect(halaman.text()).toContain('Datanya dihapus pada 5 Januari 2027')
    expect(halaman.get('header a[href="/notifikasi"]').attributes('aria-label')).toContain(
      'Notifikasi, 3 belum dibaca',
    )

    rute['GET /notifikasi?halaman=1'] = daftarNotifikasi(items, 2)
    await halaman.get('[data-aksi="baca"]').trigger('click')
    await flushPromises()

    expect(kirim.map((k) => k.kunci)).toContain(`POST /notifikasi/${u(1)}/baca`)
    expect(halaman.get('header a[href="/notifikasi"]').attributes('aria-label')).toContain(
      '2 belum dibaca',
    )
  })

  it('tidak menyisakan jumlah akun lama sesudah ganti akun', async () => {
    const { rute } = server({ 'GET /notifikasi?halaman=1': daftarNotifikasi(items, 3) })
    const { halaman } = await buka('/pengaturan')
    expect(halaman.get('header a[href="/notifikasi"]').attributes('aria-label')).toContain(
      '3 belum dibaca',
    )

    rute['GET /notifikasi?halaman=1'] = gagal
    const akun = useAkunStore()
    akun.pengguna = null
    await flushPromises()
    akun.pengguna = { ...orang, id: u(2) }
    await flushPromises()

    expect(halaman.get('header a[href="/notifikasi"]').attributes('aria-label')).not.toContain(
      'belum dibaca',
    )
  })
})

describe('kalender', () => {
  it('menambah item', async () => {
    const { kirim } = server({ 'POST /kalender': [201, { data: episode, meta }] })
    const { halaman } = await buka('/kalender')

    await halaman.get('[data-aksi="baru"]').trigger('click')
    await halaman.get('input[name="judul"]').setValue('Baru')
    await halaman.get('form').trigger('submit')
    await flushPromises()

    expect(kirim.at(-1)).toEqual({
      kunci: 'POST /kalender',
      isi: { judul: 'Baru', status: 'ide', jadwal_pada: null, terbit_pada: null },
    })
    expect(halaman.find('dialog').exists()).toBe(false)
  })

  it('mengubah, menandai terbit, dan menghapus sesudah konfirmasi', async () => {
    const { kirim } = server({
      [`PATCH /kalender/${u(4)}`]: data(episode),
      [`DELETE /kalender/${u(4)}`]: [204],
    })
    const { halaman } = await buka('/kalender')

    await halaman.get('[data-aksi="terbit"]').trigger('click')
    await flushPromises()
    expect(kirim.at(-1)).toEqual({ kunci: `PATCH /kalender/${u(4)}`, isi: { status: 'terbit' } })

    await halaman.get('[data-aksi="ubah"]').trigger('click')
    await halaman.get('input[name="judul"]').setValue('Ganti')
    await halaman.get('form').trigger('submit')
    await flushPromises()
    expect(kirim.at(-1)?.isi).toEqual({
      judul: 'Ganti',
      status: 'dijadwalkan',
      jadwal_pada: '2026-12-31',
      terbit_pada: null,
    })

    const sebelum = kirim.length
    await halaman.get('[data-aksi="hapus"]').trigger('click')
    expect(kirim).toHaveLength(sebelum)
    await halaman.get('[data-aksi="ya"]').trigger('click')
    await flushPromises()
    expect(kirim.at(-1)?.kunci).toBe(`DELETE /kalender/${u(4)}`)
  })

  it('menampilkan pesan server dan menahan isian bila simpan ditolak', async () => {
    server({ 'POST /kalender': [422, { kode: 'isian', pesan: 'Judul wajib diisi.' }] })
    const { halaman } = await buka('/kalender')

    await halaman.get('[data-aksi="baru"]').trigger('click')
    await halaman.get('input[name="judul"]').setValue('X')
    await halaman.get('form').trigger('submit')
    await flushPromises()

    expect(halaman.get('[role="alert"]').text()).toBe('Judul wajib diisi.')
    expect((halaman.get('input[name="judul"]').element as HTMLInputElement).value).toBe('X')
  })

  it('menampilkan kosong', async () => {
    server({ 'GET /kalender?halaman=1': data(halamanIsi([]), 'kosong') })
    const { halaman } = await buka('/kalender')

    expect(halaman.text()).toContain('Belum ada episode.')
  })
})

describe('pengaturan', () => {
  it('menyimpan semua isian', async () => {
    const { kirim } = server({ 'PUT /pengaturan': data(setelan) })
    const { halaman } = await buka('/pengaturan')

    await halaman.get('input[name="hari_tanpa_upload"]').setValue('30')
    await halaman.get('input[name="email_laporan"]').setValue(false)
    await halaman.get('form').trigger('submit')
    await flushPromises()

    expect(kirim.at(-1)).toEqual({
      kunci: 'PUT /pengaturan',
      isi: { ...setelan, hari_tanpa_upload: 30, email_laporan: false },
    })
    expect(halaman.text()).toContain('Pengaturan disimpan.')
  })
})
