import { modulSaya, u } from '../../../uji'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../../../global/app.vue'
import { buatRouter } from '../../../global/routes'
import { useAkunStore } from '../../akun/stores/akun'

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
const data = (isi: unknown, kecukupan = 'cukup', status = 200): Jawaban => [
  status,
  { data: isi, meta: { ...meta, kecukupan } },
]
const galat = (status: number, kode: string): Jawaban => [status, { kode, pesan: 'Pesan server.' }]

const percakapan = (id: number, judul: string | null) => ({
  id: u(id),
  judul,
  diperbarui_pada: meta.data_sampai,
})
const daftar = (items: unknown[]) =>
  data(
    { items, halaman: 1, total_halaman: 1, total: items.length },
    items.length ? 'cukup' : 'kosong',
  )
const pesan = (id: number, peran: string, isi: string, lain: object = {}) => ({
  id: u(id),
  peran,
  isi,
  ditolak: false,
  data_mentah: null,
  dibuat_pada: meta.data_sampai,
  ...lain,
})
const riwayat = (items: unknown[]) => data({ items }, items.length ? 'cukup' : 'kosong')
const kuota = (terpakai = 2, tersedia = true) => ({
  harian: { terpakai, batas: 30 },
  bulanan: { terpakai: 10, batas: 200 },
  tersedia,
})
const terkirim = () =>
  data(
    {
      pertanyaan: pesan(11, 'pengguna', 'Berapa views?'),
      jawaban: pesan(12, 'asisten', 'Baris satu\n<b>dua</b>'),
      kuota: kuota(3),
    },
    'cukup',
    201,
  )

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban | Promise<Jawaban>> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
    'GET /kanal': data([]),
    'GET /notifikasi?halaman=1': data({
      items: [],
      halaman: 1,
      total_halaman: 1,
      total: 0,
      belum_dibaca: 0,
    }),
    'GET /percakapan?halaman=1': daftar([percakapan(1, 'Soal views'), percakapan(2, null)]),
    [`GET /percakapan/${u(1)}/pesan`]: riwayat([]),
    [`GET /percakapan/${u(2)}/pesan`]: riwayat([pesan(20, 'pengguna', 'Isi percakapan dua')]),
    'GET /kuota': data(kuota()),
    ...lain,
  }
  const kirim: { kunci: string; isi: unknown }[] = []
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    if (kunci === 'GET /csrf') return new Response(null, { status: 204 })
    if (pilihan?.method !== 'GET') {
      kirim.push({ kunci, isi: pilihan?.body ? JSON.parse(String(pilihan.body)) : undefined })
    }
    const [status, isi] = await (rute[kunci] ?? galat(500, 'x'))
    return new Response(status === 204 ? null : JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  return { rute, kirim }
}

/** Jawaban yang baru tiba saat `selesai` dipanggil. */
function tunda() {
  let selesai!: (jawaban: Jawaban) => void
  const janji = new Promise<Jawaban>((r) => (selesai = r))
  return { janji, selesai }
}

async function buka() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push('/chat')
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  const percakapanKe = async (i: number) => {
    await halaman.findAll('[data-aksi="buka"]')[i]!.trigger('click')
    await flushPromises()
  }
  const tanya = async (teks = 'Berapa views?') => {
    await halaman.get('textarea').setValue(teks)
    await halaman.get('form').trigger('submit')
    await flushPromises()
  }
  const kotak = () => halaman.get('textarea').element.value
  return { halaman, percakapanKe, tanya, kotak }
}

afterEach(() => vi.unstubAllGlobals())

describe('chat', () => {
  it('menampilkan daftar, sisa kuota, dan keadaan kosong', async () => {
    server({ 'GET /percakapan?halaman=1': daftar([]) })
    const { halaman } = await buka()

    expect(halaman.text()).toContain('Belum ada percakapan.')
    expect(halaman.get('[data-uji="kuota"]').text()).toContain('Sisa 28 dari 30 hari ini')
    expect(halaman.get('[data-uji="kuota"]').text()).toContain('190 dari 200 bulan ini')
  })

  it('menampilkan gagal memuat dan bisa mencoba lagi', async () => {
    const { rute } = server()
    const benar = rute['GET /percakapan?halaman=1']!
    rute['GET /percakapan?halaman=1'] = galat(500, 'x')
    const { halaman } = await buka()
    expect(halaman.get('[role="alert"]').text()).toBe('Pesan server.')

    rute['GET /percakapan?halaman=1'] = benar
    await halaman.get('[data-aksi="ulang"]').trigger('click')
    await flushPromises()
    expect(halaman.find('[role="alert"]').exists()).toBe(false)
  })

  it('mengirim sekali saja dan menampilkan jawaban sebagai teks biasa', async () => {
    const lambat = tunda()
    const { rute, kirim } = server()
    rute[`POST /percakapan/${u(1)}/pesan`] = lambat.janji
    const { halaman, percakapanKe, tanya, kotak } = await buka()
    await percakapanKe(0)

    await tanya('  Berapa views?  ')
    await halaman.get('form').trigger('submit')
    await flushPromises()
    expect(kirim).toEqual([
      { kunci: `POST /percakapan/${u(1)}/pesan`, isi: { isi: 'Berapa views?' } },
    ])
    expect(halaman.text()).toContain('Sedang memproses')
    expect(halaman.get('button[type="submit"]').attributes('disabled')).toBeDefined()

    lambat.selesai(terkirim())
    await flushPromises()
    expect(halaman.text()).not.toContain('Sedang memproses')
    expect(halaman.get('article.asisten .isi').element.textContent).toBe('Baris satu\n<b>dua</b>')
    expect(halaman.find('article b').exists()).toBe(false)
    expect(halaman.get('[data-uji="kuota"]').text()).toContain('27 dari 30')
    expect(kotak()).toBe('')
  })

  it.each([
    [429, 'kuota_habis', 'Kuota pesan sudah habis'],
    [503, 'batas_biaya', 'Batas biaya AI tercapai'],
    [503, 'ai_tidak_tersedia', 'Layanan AI sedang mati'],
    [422, 'tanpa_kanal', 'Sambungkan kanal YouTube'],
  ])('galat %i %s: pesan jelas dan teks tetap di kotak', async (status, kode, teks) => {
    server({ [`POST /percakapan/${u(1)}/pesan`]: galat(status, kode) })
    const { halaman, percakapanKe, tanya, kotak } = await buka()
    await percakapanKe(0)
    await tanya()

    expect(halaman.get('.keadaan').text()).toContain(teks)
    expect(kotak()).toBe('Berapa views?')
  })

  it('tidak menampilkan jawaban lambat di percakapan lain', async () => {
    const lambat = tunda()
    const { rute } = server()
    rute[`POST /percakapan/${u(1)}/pesan`] = lambat.janji
    const { halaman, percakapanKe, tanya } = await buka()
    await percakapanKe(0)
    await tanya()
    await percakapanKe(1)
    expect(halaman.text()).not.toContain('Sedang memproses')

    lambat.selesai(terkirim())
    await flushPromises()
    expect(halaman.text()).toContain('Isi percakapan dua')
    expect(halaman.find('article.asisten').exists()).toBe(false)
  })

  it('membuang riwayat lambat dari percakapan yang sudah ditinggalkan', async () => {
    const lambat = tunda()
    const { rute } = server()
    rute[`GET /percakapan/${u(1)}/pesan`] = lambat.janji
    const { halaman, percakapanKe } = await buka()
    await percakapanKe(0)
    await percakapanKe(1)

    lambat.selesai(riwayat([pesan(1, 'pengguna', 'Punya percakapan satu')]))
    await flushPromises()
    expect(halaman.text()).not.toContain('Punya percakapan satu')
    expect(halaman.text()).toContain('Isi percakapan dua')
  })

  it('mengosongkan semua saat ganti akun, termasuk jawaban yang masih ditunggu', async () => {
    const lambat = tunda()
    const { rute } = server()
    rute[`POST /percakapan/${u(1)}/pesan`] = lambat.janji
    const { halaman, percakapanKe, tanya } = await buka()
    await percakapanKe(0)
    await tanya('Rahasia akun satu')

    rute['GET /percakapan?halaman=1'] = daftar([])
    const akun = useAkunStore()
    akun.pengguna = null
    await flushPromises()
    akun.pengguna = { ...orang, id: u(2) }
    await flushPromises()
    lambat.selesai(terkirim())
    await flushPromises()

    await halaman.get('a[href="/chat"]').trigger('click')
    await flushPromises()
    expect(halaman.text()).toContain('Pilih percakapan')
    expect(halaman.text()).not.toContain('Soal views')
    expect(halaman.text()).not.toContain('Berapa views?')
  })

  it('merender data mentah sebagai tabel dengan "-" untuk null', async () => {
    server({
      [`GET /percakapan/${u(1)}/pesan`]: riwayat([
        pesan(1, 'asisten', 'Pesan baku.', {
          ditolak: true,
          data_mentah: [
            { judul: 'Video', kolom: ['Judul', 'Views', 'Sub'], baris: [['Sambal', 1200, null]] },
          ],
        }),
      ]),
    })
    const { halaman, percakapanKe } = await buka()
    await percakapanKe(0)

    expect(halaman.get('caption').text()).toBe('Tabel 1. Video')
    expect(halaman.get('[data-aksi="lihat-tabel"]').text()).toBe('Lihat tabel 1')
    expect(halaman.findAll('tbody td').map((s) => s.text())).toEqual(['Sambal', '1.200', '-'])
  })

  it('mengunci kirim bila kuota tidak tersedia', async () => {
    server({ 'GET /kuota': data(kuota(30, false)) })
    const { halaman, percakapanKe } = await buka()
    await percakapanKe(0)
    await halaman.get('textarea').setValue('Halo')

    expect(halaman.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    expect(halaman.text()).toContain('Pesan hari ini sudah habis')
    expect(halaman.get('textarea').attributes('maxlength')).toBe('1000')
  })

  it('menyebut sebab yang belum pasti bila AI tertutup padahal kuota masih ada', async () => {
    server({ 'GET /kuota': data(kuota(2, false)) })
    const { halaman } = await buka()

    expect(halaman.text()).toContain('Tanya belum bisa dipakai')
  })

  it('memulai percakapan dari pertanyaan pertama tanpa memilih dulu', async () => {
    const { kirim } = server({
      'POST /percakapan': data(percakapan(3, null), 'cukup', 201),
      [`GET /percakapan/${u(3)}/pesan`]: riwayat([]),
      [`POST /percakapan/${u(3)}/pesan`]: terkirim(),
    })
    const { halaman, tanya } = await buka()
    await tanya()

    expect(kirim.map((k) => k.kunci)).toEqual([
      'POST /percakapan',
      `POST /percakapan/${u(3)}/pesan`,
    ])
    expect(halaman.find('article.asisten').exists()).toBe(true)
  })

  it('membuat percakapan, lalu menghapus sesudah konfirmasi', async () => {
    const { kirim } = server({
      'POST /percakapan': data(percakapan(2, null), 'cukup', 201),
      [`DELETE /percakapan/${u(1)}`]: [204],
    })
    const { halaman } = await buka()

    await halaman.get('[data-aksi="buat"]').trigger('click')
    await flushPromises()
    expect(halaman.text()).toContain('Isi percakapan dua')

    await halaman.get('[data-aksi="hapus"]').trigger('click')
    expect(kirim).toHaveLength(1)
    await halaman.get('[data-aksi="ya"]').trigger('click')
    await flushPromises()
    expect(kirim.at(-1)?.kunci).toBe(`DELETE /percakapan/${u(1)}`)
  })

  it('menjelaskan bila percakapan tidak bisa dibuat karena tanpa kanal', async () => {
    server({ 'POST /percakapan': galat(422, 'tanpa_kanal') })
    const { halaman } = await buka()
    await halaman.get('[data-aksi="buat"]').trigger('click')
    await flushPromises()

    expect(halaman.get('.keadaan').text()).toContain('Tanya butuh kanal')
    expect(halaman.get('.keadaan a').attributes('href')).toBe('/kanal?tab=sambungan')
  })
})
