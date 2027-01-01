import { modulSaya, u } from './'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'

const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
const orang = {
  id: u(1),
  nama: 'Ani',
  email: 'ani@example.com',
  zona_waktu: 'Asia/Jakarta',
  perlu_setuju: false,
  versi_ketentuan: 1,
}
const aktif = {
  id: u(7),
  judul: 'Dapur Ani',
  status: 'aktif',
  status_sebab: null,
  terputus_pada: null,
  dihapus_pada: null,
  data_sampai: null,
  direkam_pada: null,
  rekam_gagal: null,
  video_gagal: null,
}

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

async function buka(alamat: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { halaman, router }
}

describe('halaman', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each(['/', '/kanal', '/akun'])('mengarahkan tamu dari %s ke /masuk', async (alamat) => {
    server({ 'GET /saya': tamu })
    const { router } = await buka(alamat)

    expect(router.currentRoute.value.path).toBe('/masuk')
  })

  it('menampilkan galat server di halaman masuk', async () => {
    server({ 'GET /saya': [503, { kode: 'x', pesan: 'Layanan mati.' }] })
    const { halaman } = await buka('/kanal')

    expect(halaman.get('[role="alert"]').text()).toBe('Layanan mati.')
  })

  it('masuk lalu melihat halaman kanal kosong', async () => {
    server({
      'GET /saya': tamu,
      'POST /login': data(orang),
      'GET /kanal': data([]),
    })
    const { halaman, router } = await buka('/masuk')

    await halaman.get('input[name="email"]').setValue(orang.email)
    await halaman.get('input[name="sandi"]').setValue('sandi-panjang')
    await halaman.get('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/')
    expect(halaman.text()).toContain('Belum ada kanal')
    expect(halaman.find('a[href="/kanal?tab=sambungan"].btn').exists()).toBe(true)
  })

  it('mengirim token undangan dari bagian #', async () => {
    const tiruan = server({
      'POST /undangan/terima': [201, { data: orang, meta }],
      'GET /kanal': data([]),
    })
    const { halaman, router } = await buka('/undangan#token-rahasia')

    await halaman.get('input[name="nama"]').setValue('Ani')
    await halaman.get('input[name="sandi"]').setValue('sandi-panjang')
    await halaman.get('input[name="setuju"]').setValue(true)
    await halaman.get('form').trigger('submit')
    await flushPromises()

    const kirim = tiruan.mock.calls.find(([alamat]) => alamat === '/api/undangan/terima')
    expect(JSON.parse(String(kirim?.[1]?.body))).toMatchObject({ token: 'token-rahasia' })
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('menolak tautan undangan tanpa token', async () => {
    server({})
    const { halaman } = await buka('/undangan')

    expect(halaman.text()).toContain('tidak lengkap')
    expect(halaman.find('form').exists()).toBe(false)
  })

  it('menampilkan hasil OAuth dan kanal aktif', async () => {
    server({ 'GET /saya': data(orang), 'GET /kanal': data([aktif]) })
    const { halaman } = await buka('/kanal?hasil=tersambung')

    expect(halaman.text()).toContain('Kanal tersambung')
    expect(halaman.text()).toContain('Dapur Ani')
    expect(halaman.find('.kartu-sambung.baik:not(.hasil) .label').text()).toBe('Tersambung')
  })

  it('menyebut kanal yang belum pernah direkam', async () => {
    server({ 'GET /saya': data(orang), 'GET /kanal': data([aktif]) })
    const { halaman } = await buka('/kanal')

    expect(halaman.text()).toContain('belum pernah direkam')
    expect(halaman.text()).not.toContain('Data sampai tanggal')
  })

  it('menampilkan tanggal data apa adanya dan sebab rekaman gagal', async () => {
    const direkam = {
      ...aktif,
      data_sampai: '2026-12-28',
      direkam_pada: '2026-12-30T03:00:00+00:00',
      rekam_gagal: 'kuota_google',
    }
    // Zona di barat UTC: tanggal data tidak boleh mundur sehari.
    const barat = {
      ...orang,
      zona_waktu: 'America/Los_Angeles',
      perlu_setuju: false,
      versi_ketentuan: 1,
    }
    server({ 'GET /saya': data(barat), 'GET /kanal': data([direkam]) })
    const { halaman } = await buka('/kanal')

    expect(halaman.text()).toContain('Data sampai tanggal 28 Desember 2026.')
    expect(halaman.text()).toContain('Terakhir direkam')
    expect(halaman.text()).toContain('Jatah permintaan ke Google sedang habis.')
  })

  it.each([
    [null, false],
    ['ditolak_google', true],
  ])('menyebut data per video yang gagal diambil (%s)', async (sebab, tampil) => {
    server({ 'GET /saya': data(orang), 'GET /kanal': data([{ ...aktif, video_gagal: sebab }]) })
    const { halaman } = await buka('/kanal')

    expect(halaman.text()).toContain('Dapur Ani')
    expect(
      halaman.text().includes('Sebagian data per video gagal diambil pada rekaman terakhir.'),
    ).toBe(tampil)
  })

  it('menampilkan kanal terputus dengan tanggal hapus', async () => {
    const terputus = {
      ...aktif,
      status: 'terputus',
      status_sebab: 'token_mati',
      terputus_pada: '2026-12-30T03:00:00+00:00',
      dihapus_pada: '2027-01-06T03:00:00+00:00',
    }
    server({ 'GET /saya': data(orang), 'GET /kanal': data([terputus]) })
    const { halaman } = await buka('/')

    // Beranda memberi peringatan beserta tanggal hapus.
    expect(halaman.text()).toContain('Dapur Ani terputus.')
    expect(halaman.text()).toContain('6 Januari 2027')
    await halaman.get('a[href="/kanal?tab=sambungan"]').trigger('click')
    await flushPromises()

    expect(halaman.text()).toContain('izin dari Google tidak berlaku lagi')
    expect(halaman.text()).toContain('6 Januari 2027')
    expect(halaman.text()).toContain('Sambungkan lagi')
    expect(halaman.text()).toContain('tiap 7 hari')
  })

  it('menghapus pesan "Kanal tersambung." sesudah kanal diputus', async () => {
    server({
      'GET /saya': data(orang),
      'GET /kanal': data([aktif]),
      [`DELETE /kanal/${u(7)}`]: data({ dicabut_di_google: true }),
    })
    const { halaman, router } = await buka('/kanal?hasil=tersambung')

    await halaman.get('[data-aksi="putus"]').trigger('click')
    await halaman.get('[data-aksi="ya"]').trigger('click')
    await flushPromises()

    expect(halaman.text()).not.toContain('Kanal tersambung')
    expect(router.currentRoute.value.fullPath).toBe('/kanal?tab=sambungan')
  })

  it.each([
    ['/masuk?hasil=belum_masuk', tamu, 'Silakan masuk dulu, lalu sambungkan kanal.'],
    ['/kanal?hasil=belum_siap', data(orang), 'Sambungan ke Google belum tersedia'],
  ])('menampilkan pesan pengalihan dari %s', async (alamat, saya, pesan) => {
    server({ 'GET /saya': saya, 'GET /kanal': data([]) })
    const { halaman } = await buka(alamat)

    expect(halaman.text()).toContain(pesan)
  })

  it('memutus hanya sesudah konfirmasi di halaman', async () => {
    const tiruan = server({
      'GET /saya': data(orang),
      'GET /kanal': data([aktif]),
      [`DELETE /kanal/${u(7)}`]: data({ dicabut_di_google: false }),
    })
    const { halaman } = await buka('/kanal?tab=sambungan')
    const terhapus = () => tiruan.mock.calls.some(([, p]) => p?.method === 'DELETE')

    await halaman.get('[data-aksi="putus"]').trigger('click')
    expect(terhapus()).toBe(false)
    await halaman.get('[data-aksi="ya"]').trigger('click')
    await flushPromises()

    expect(terhapus()).toBe(true)
    expect(halaman.text()).toContain('belum tercabut')
  })

  it('menghapus akun lalu kembali ke halaman masuk', async () => {
    server({
      'GET /saya': data(orang),
      'DELETE /akun': data({ dicabut_di_google: true }),
    })
    const { halaman, router } = await buka('/akun')

    await halaman.get('[data-aksi="hapus"]').trigger('click')
    await halaman.get('input[name="sandi"]').setValue('sandi-panjang')
    await halaman.get('[data-form="hapus-akun"]').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/masuk')
    expect(halaman.text()).toContain('semua datanya sudah dihapus')
  })

  it('mengalihkan /akun ke pengaturan dengan nama dan email yang hanya dibaca', async () => {
    server({ 'GET /saya': data(orang) })
    const { halaman, router } = await buka('/akun')

    expect(router.currentRoute.value.path).toBe('/pengaturan')
    const email = halaman.get('input[name="email_akun"]')
    expect((email.element as HTMLInputElement).value).toBe(orang.email)
    expect(email.attributes('readonly')).toBeDefined()
    // Bagian akun tetap tampil walau pengaturan gagal dimuat.
    expect(halaman.text()).toContain('Pengaturan gagal dimuat')
  })

  it('kembali ke /masuk saat sesi habis', async () => {
    server({ 'GET /saya': data(orang), 'GET /kanal': tamu })
    const { router } = await buka('/kanal')

    expect(router.currentRoute.value.path).toBe('/masuk')
  })
})
