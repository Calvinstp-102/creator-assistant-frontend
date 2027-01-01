import { modulSaya, u } from '../../../uji'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../../../global/app.vue'
import { VERSI_KETENTUAN } from '../ketentuan'
import { KONTAK } from '../kontak'
import { buatRouter } from '../../../global/routes'

const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
const orang = {
  id: u(1),
  nama: 'Ani',
  email: 'ani@example.com',
  zona_waktu: 'Asia/Jakarta',
  perlu_setuju: false,
  versi_ketentuan: 2,
}
const belum = { ...orang, perlu_setuju: true }

type Jawaban = [number, object?]

/** Jawaban per "METODE /alamat"; selain daftar modul, yang tidak disebut dianggap gagal. */
function server(lain: Record<string, Jawaban>) {
  const rute: Record<string, Jawaban> = { 'GET /modul': data(modulSaya()), ...lain }
  const tiruan = vi.fn<typeof fetch>(async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    const [status, isi] = rute[kunci] ?? (kunci === 'GET /csrf' ? [204] : [500, {}])
    return new Response(status === 204 ? null : JSON.stringify(isi), { status })
  })
  vi.stubGlobal('fetch', tiruan)
  return tiruan
}

const data = (isi: unknown): Jawaban => [200, { data: isi, meta }]
const tamu: Jawaban = [401, { kode: 'belum_masuk', pesan: 'Silakan masuk dulu.' }]
const tahan: Jawaban = [403, { kode: 'perlu_setuju', pesan: 'Setujui dulu.' }]

const dipanggil = (tiruan: ReturnType<typeof server>, alamat: string) =>
  tiruan.mock.calls.filter(([a]) => String(a) === `/api${alamat}`)

async function buka(alamat: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { halaman, router }
}

describe('persetujuan', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each(['/privasi', '/ketentuan'])('membuka %s tanpa masuk', async (alamat) => {
    const tiruan = server({})
    const { halaman, router } = await buka(alamat)

    expect(router.currentRoute.value.path).toBe(alamat)
    expect(halaman.text()).toContain(KONTAK.nama)
    expect(halaman.find(`a[href="mailto:${KONTAK.email}"]`).exists()).toBe(true)
    expect(tiruan).not.toHaveBeenCalled()
  })

  it('memuat tautan wajib di kebijakan dan ketentuan', async () => {
    server({})
    const privasi = (await buka('/privasi')).halaman

    expect(privasi.text()).toContain('YouTube API Services')
    for (const alamat of [
      'http://www.google.com/policies/privacy',
      'https://security.google.com/settings/security/permissions',
    ])
      expect(privasi.find(`a[href="${alamat}"]`).exists()).toBe(true)

    const ketentuan = (await buka('/ketentuan')).halaman
    expect(ketentuan.find('a[href="https://www.youtube.com/t/terms"]').exists()).toBe(true)
  })

  it.each(['/', '/kanal', '/pengaturan'])(
    'mengalihkan %s ke persetujuan tanpa menu dan tanpa memuat data',
    async (alamat) => {
      const tiruan = server({ 'GET /saya': data(belum) })
      const { halaman, router } = await buka(alamat)

      expect(router.currentRoute.value.path).toBe('/persetujuan')
      expect(halaman.find('header').exists()).toBe(false)
      expect(tiruan.mock.calls.every(([a]) => a === '/api/saya')).toBe(true)
    },
  )

  // Server uji menyebut versi 2, bundel memuat teks versi lain: yang dikirim versi teksnya.
  it('mengirim versi teks yang dibaca sesudah kotak dicentang', async () => {
    const tiruan = server({
      'GET /saya': data(belum),
      'POST /persetujuan': data(orang),
      'GET /kanal': data([]),
    })
    const { halaman, router } = await buka('/persetujuan')
    const kotak = halaman.get<HTMLInputElement>('input[name="setuju"]')

    expect(kotak.element.checked).toBe(false)
    await halaman.get('[data-form="setuju"]').trigger('submit')
    await flushPromises()
    expect(dipanggil(tiruan, '/persetujuan')).toHaveLength(0)

    await kotak.setValue(true)
    await halaman.get('[data-form="setuju"]').trigger('submit')
    await flushPromises()

    const [kirim] = dipanggil(tiruan, '/persetujuan')
    expect(JSON.parse(String(kirim?.[1]?.body))).toEqual({ versi: VERSI_KETENTUAN })
    expect(router.currentRoute.value.path).toBe('/')
    expect(halaman.find('header').exists()).toBe(true)
    expect(dipanggil(tiruan, '/notifikasi?halaman=1')).toHaveLength(1)
  })

  it('tetap di halaman bila versinya ditolak', async () => {
    server({
      'GET /saya': data(belum),
      'POST /persetujuan': [422, { kode: 'x', pesan: 'Muat ulang halaman.' }],
    })
    const { halaman, router } = await buka('/persetujuan')

    await halaman.get('input[name="setuju"]').setValue(true)
    await halaman.get('[data-form="setuju"]').trigger('submit')
    await flushPromises()

    expect(halaman.get('[role="alert"]').text()).toBe('Muat ulang halaman.')
    expect(router.currentRoute.value.path).toBe('/persetujuan')
  })

  it('bisa keluar tanpa setuju', async () => {
    server({ 'GET /saya': data(belum), 'POST /logout': [204] })
    const { halaman, router } = await buka('/persetujuan')

    await halaman.get('[data-aksi="keluar"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/masuk')
  })

  it('bisa menghapus akun tanpa setuju', async () => {
    server({ 'GET /saya': data(belum), 'DELETE /akun': data({ dicabut_di_google: true }) })
    const { halaman, router } = await buka('/persetujuan')

    expect(halaman.text()).toContain('Data di YouTube tidak ikut terhapus.')
    await halaman.get('[data-aksi="hapus"]').trigger('click')
    await halaman.get('input[name="sandi"]').setValue('sandi-panjang')
    await halaman.get('[data-form="hapus-akun"]').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/masuk')
  })

  it('pindah ke persetujuan saat server menjawab 403 perlu_setuju', async () => {
    let versiNaik = false
    const tiruan = server({})
    tiruan.mockImplementation(async (alamat) => {
      let jawaban: Jawaban = data(versiNaik ? belum : orang)
      if (alamat !== '/api/saya') {
        versiNaik = true
        jawaban = tahan
      }
      return new Response(JSON.stringify(jawaban[1]), { status: jawaban[0] })
    })
    const { router } = await buka('/kanal')

    expect(router.currentRoute.value.path).toBe('/persetujuan')
  })

  it('mengembalikan yang sudah setuju dan tamu dari /persetujuan', async () => {
    server({ 'GET /saya': data(orang), 'GET /kanal': data([]) })
    expect((await buka('/persetujuan')).router.currentRoute.value.path).toBe('/')

    server({ 'GET /saya': tamu })
    expect((await buka('/persetujuan')).router.currentRoute.value.path).toBe('/masuk')
  })

  it('membuat akun dari undangan hanya dengan persetujuan', async () => {
    const tiruan = server({
      'POST /undangan/terima': [201, { data: orang, meta }],
      'GET /kanal': data([]),
    })
    const { halaman } = await buka('/undangan#token-uji')

    await halaman.get('input[name="nama"]').setValue('Ani')
    await halaman.get('input[name="sandi"]').setValue('sandi-panjang')
    await halaman.get('form').trigger('submit')
    await flushPromises()
    expect(dipanggil(tiruan, '/undangan/terima')).toHaveLength(0)

    await halaman.get('input[name="setuju"]').setValue(true)
    await halaman.get('form').trigger('submit')
    await flushPromises()

    const [kirim] = dipanggil(tiruan, '/undangan/terima')
    expect(JSON.parse(String(kirim?.[1]?.body))).toMatchObject({ setuju: true })
  })
})
