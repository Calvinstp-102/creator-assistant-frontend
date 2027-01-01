import { modulSaya, u } from '../../../uji'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../../../global/app.vue'
import { buatRouter } from '../../../global/routes'
import { useAkunStore } from '../../akun/stores/akun'
import { useRencanaStore } from '../stores/rencana'

const meta = { data_sampai: '2026-12-31T03:00:00+00:00', kecukupan: 'cukup' }
const orang = {
  id: u(1),
  nama: 'Ani',
  email: 'ani@example.com',
  zona_waktu: 'Asia/Jakarta',
  perlu_setuju: false,
  versi_ketentuan: 1,
}

type Jawaban = [number, object?]
const data = (isi: unknown, status = 200): Jawaban => [status, { data: isi, meta }]
const usul = (judul: string, lain: object = {}) => ({
  tanggal: '2027-01-05',
  judul,
  ide_id: null,
  asal: 'baru',
  alasan: null,
  ...lain,
})
const keadaan = (usulan: unknown[] | null, lain: object = {}, status = 'usul') => ({
  minggu: '2027-01-04',
  sisa_buat: 2,
  tersedia: true,
  rencana: usulan === null ? null : { id: u(9), status, usulan },
  ...lain,
})

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
    'GET /notifikasi?halaman=1': data({
      items: [],
      halaman: 1,
      total_halaman: 1,
      total: 0,
      belum_dibaca: 0,
    }),
    'GET /rencana': data(keadaan(null)),
    ...lain,
  }
  const kiriman: Record<string, unknown> = {}
  const panggilan: string[] = []
  const tahan: { janji?: Promise<void> } = {}
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    if (kunci === 'GET /csrf') return new Response(null, { status: 204 })
    panggilan.push(kunci)
    if (typeof pilihan?.body === 'string') kiriman[kunci] = JSON.parse(pilihan.body)
    if (pilihan?.method === 'POST') await tahan.janji
    const [status, isi] = rute[kunci] ?? [500, { kode: 'x', pesan: 'Server sibuk.' }]
    return new Response(status === 204 ? null : JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  return { rute, kiriman, panggilan, tahan }
}

async function buka() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push('/rencana')
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  const tombol = (aksi: string) => halaman.get(`[data-aksi="${aksi}"]`)
  const judul = () =>
    halaman.findAll<HTMLInputElement>('[name="judul"]').map((i) => i.element.value)
  return { halaman, router, tombol, judul }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T03:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('rencana minggu depan', () => {
  it('meminta usul sekali saja selagi diproses, lalu menampilkannya', async () => {
    const { panggilan, tahan } = server({
      'POST /rencana': data(
        keadaan(
          [
            usul('<b>Tebal</b>', { alasan: '<i>miring</i>' }),
            usul('Dari bank', { ide_id: u(3), asal: 'ide' }),
          ],
          { sisa_buat: 1 },
        ),
        201,
      ),
    })
    const { halaman, tombol, judul } = await buka()
    expect(halaman.text()).toContain('4 sampai 10 Januari 2027')
    expect(halaman.text()).toContain('dikirim ke Claude')
    expect(tombol('usulkan').text()).toBe('Susun rencana minggu depan')

    let lepas = () => {}
    tahan.janji = new Promise((r) => (lepas = r))
    await tombol('usulkan').trigger('click')
    await useRencanaStore().buat()
    expect(halaman.text()).toContain('Sedang memproses')
    expect(tombol('usulkan').attributes('disabled')).toBeDefined()
    lepas()
    await flushPromises()

    expect(panggilan.filter((p) => p === 'POST /rencana')).toHaveLength(1)
    expect(judul()).toEqual(['<b>Tebal</b>', 'Dari bank'])
    expect(halaman.text()).toContain('<i>miring</i>')
    expect(halaman.find('i').exists()).toBe(false)
    expect(halaman.text()).toContain('Usul baru')
    expect(halaman.text()).toContain('Dari bank ide')
    expect(halaman.text()).toContain('untuk minggu ini tinggal 1.')
    expect(tombol('usulkan').text()).toBe('Susun ulang')
  })

  it('mengirim hasil ubahan tanpa usul yang dibuang, lalu hanya baca', async () => {
    const { rute, kiriman } = server({
      'GET /rencana': data(keadaan([usul('Satu'), usul('Dua', { ide_id: u(3), asal: 'ide' })])),
      [`POST /rencana/${u(9)}/setujui`]: data({ items: [] }),
    })
    const { halaman, tombol } = await buka()
    const tanggal = halaman.get('[name="tanggal"]')
    expect(tanggal.attributes()).toMatchObject({ min: '2027-01-04', max: '2027-01-10' })

    await halaman.get('[aria-label="Buang usul 1"]').trigger('click')
    await halaman.get('[name="judul"]').setValue('Dua baru')
    await halaman.get('[name="tanggal"]').setValue('2027-01-11')
    expect(tombol('setujui').attributes('disabled')).toBeDefined()
    await halaman.get('[name="tanggal"]').setValue('2027-01-08')

    rute['GET /rencana'] = data(keadaan([usul('Dua baru')], {}, 'disetujui'))
    await halaman.get('form').trigger('submit')
    await flushPromises()

    expect(kiriman[`POST /rencana/${u(9)}/setujui`]).toEqual({
      usulan: [{ tanggal: '2027-01-08', judul: 'Dua baru', ide_id: u(3) }],
    })
    expect(halaman.find('input').exists()).toBe(false)
    expect(halaman.find('[data-aksi="usulkan"]').exists()).toBe(false)
    expect(halaman.text()).toContain('Sudah disetujui')
    expect(halaman.find('main a').attributes('href')).toBe('/kalender')
  })

  it('mempertahankan ubahan setelah pindah halaman', async () => {
    server({ 'GET /rencana': data(keadaan([usul('Satu')])) })
    const { halaman, router, judul } = await buka()
    await halaman.get('[name="judul"]').setValue('Ubahan')
    await router.push('/status')
    await router.push('/rencana')
    await flushPromises()
    expect(judul()).toEqual(['Ubahan'])
  })

  it.each([
    [422, 'sudah_disetujui', 'sudah disetujui'],
    [422, 'minggu_penuh', 'sudah penuh'],
    [429, 'kuota_habis', 'sudah habis'],
    [503, 'batas_biaya', 'Batas biaya'],
    [503, 'ai_tidak_tersedia', 'sedang tidak tersedia'],
    [503, 'usul_gagal', 'tidak berhasil dibuat'],
  ])('menjelaskan galat %s %s dan tetap menampilkan usul lama', async (status, kode, pesan) => {
    server({
      'GET /rencana': data(keadaan([usul('Lama')])),
      'POST /rencana': [status, { kode, pesan: 'mentah' }],
    })
    const { halaman, tombol, judul } = await buka()
    await tombol('usulkan').trigger('click')
    await flushPromises()
    expect(halaman.get('[role="alert"]').text()).toContain(pesan)
    expect(judul()).toEqual(['Lama'])
  })

  it('menonaktifkan tombol bila kesempatan habis', async () => {
    server({ 'GET /rencana': data(keadaan([], { sisa_buat: 0 })) })
    const { halaman, tombol } = await buka()
    expect(halaman.text()).toContain('belum menghasilkan usul')
    expect(tombol('usulkan').attributes('disabled')).toBeDefined()
  })

  it('menampilkan gagal muat dengan tombol coba lagi', async () => {
    const { rute } = server({ 'GET /rencana': [500, { kode: 'x', pesan: 'Server sibuk.' }] })
    const { halaman, tombol } = await buka()
    expect(halaman.get('[role="alert"]').text()).toBe('Server sibuk.')
    rute['GET /rencana'] = data(keadaan(null))
    await tombol('ulang').trigger('click')
    await flushPromises()
    expect(halaman.text()).toContain('Belum ada usul')
  })

  it('mengosongkan saat akun berganti dan membuang jawaban akun lama', async () => {
    const { tahan } = server({
      'GET /rencana': data(keadaan([usul('Milik Ani')])),
      'POST /rencana': data(keadaan([usul('Terlambat')]), 201),
    })
    const { tombol } = await buka()
    let lepas = () => {}
    tahan.janji = new Promise((r) => (lepas = r))
    await tombol('usulkan').trigger('click')
    useAkunStore().pengguna = { ...orang, id: u(2) }
    await flushPromises()
    lepas()
    await flushPromises()

    const toko = useRencanaStore()
    expect(toko.draf).toEqual([])
    expect(toko.keadaan.isi).toBeNull()
    expect(toko.mengirim).toBeNull()
  })
})
