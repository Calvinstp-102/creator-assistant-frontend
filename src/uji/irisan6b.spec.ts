import { modulSaya, u } from './'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../global/app.vue'
import { buatRouter } from '../global/routes'
import { useKalenderStore } from '../modules/rencana/stores/kalender'

const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
// Zona di barat UTC: tanggal momen dan target tidak boleh mundur sehari.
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
const setelan = {
  hari_tanpa_upload: 14,
  email_laporan: true,
  email_pengingat: true,
  email_kanal_terputus: true,
  target_jumlah: 2,
  target_periode: 'minggu',
  ingatkan_momen: true,
}
const target = {
  periode: 'minggu',
  jumlah: 2,
  terbit: 1,
  mulai: '2026-12-28',
  sampai: '2027-01-03',
}
const sebulan = (momen: unknown[] = [], isiTarget: unknown = null) =>
  data({ items: [], terpotong: false, momen, target: isiTarget }, 'kosong')
const DESEMBER = 'GET /kalender/bulan?bulan=2026-12'

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
    'GET /kalender/tertunggak': data({ items: [], terpotong: false }),
    'GET /notifikasi?halaman=1': data(
      { items: [], halaman: 1, total_halaman: 1, total: 0, belum_dibaca: 0 },
      'kosong',
    ),
    'GET /kalender?halaman=1': data(
      { items: [], halaman: 1, total_halaman: 1, total: 0 },
      'kosong',
    ),
    'GET /pengaturan': data(setelan),
    [DESEMBER]: sebulan(),
    'GET /kalender/bulan?bulan=2027-01': sebulan(),
    'GET /kalender/bulan?bulan=2027-02': sebulan(),
    ...lain,
  }
  const kiriman: Record<string, unknown> = {}
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    if (kunci === 'GET /csrf') return new Response(null, { status: 204 })
    if (typeof pilihan?.body === 'string') kiriman[kunci] = JSON.parse(pilihan.body)
    const [status, isi] = rute[kunci] ?? [500, { kode: 'x', pesan: 'Server sibuk.' }]
    return new Response(status === 204 ? null : JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  return { rute, kiriman }
}

async function buka(alamat: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return halaman
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('pengaturan target dan momen', () => {
  it('mengirim semua field; jumlah yang dikosongkan menjadi null', async () => {
    const { kiriman } = server({ 'PUT /pengaturan': data(setelan) })
    const halaman = await buka('/pengaturan')
    const simpan = async () => {
      await halaman.get('form').trigger('submit')
      await flushPromises()
      return kiriman['PUT /pengaturan']
    }

    await halaman.get('[name="target_jumlah"]').setValue('5')
    await halaman.get('[data-periode="bulan"]').trigger('click')
    await halaman.get('[name="ingatkan_momen"]').setValue(false)
    expect(await simpan()).toEqual({
      ...setelan,
      target_jumlah: 5,
      target_periode: 'bulan',
      ingatkan_momen: false,
    })

    await halaman.get('[name="target_jumlah"]').setValue('')
    expect(await simpan()).toMatchObject({ target_jumlah: null, target_periode: 'bulan' })

    await halaman.get('[name="pakai_target"]').setValue(true)
    expect(await simpan()).toMatchObject({ target_jumlah: 1 })
    await halaman.get('[name="pakai_target"]').setValue(false)
    expect(await simpan()).toMatchObject({ target_jumlah: null })
  })
})

describe('momen dan target di kalender', () => {
  it('menampilkan momen di tanggalnya, juga bila tanpa episode', async () => {
    server({
      [DESEMBER]: sebulan([
        { nama: 'Natal', tanggal: '2026-12-29', perkiraan: false },
        { nama: 'Isra Miraj', tanggal: '2026-12-31', perkiraan: true },
      ]),
    })
    const halaman = await buka('/kalender')

    expect(halaman.text()).toContain('Minggu ini kosong.')
    const momen = (iso: string) => halaman.get(`.hari:has([data-tanggal="${iso}"]) .momen`).text()
    expect(momen('2026-12-29')).toContain('Natal')
    expect(momen('2026-12-31')).toContain('Isra Miraj (perkiraan)')
    expect(halaman.find('[data-bagian="target"]').exists()).toBe(false)
  })

  it('menampilkan kemajuan target tanpa persentase dan menyegarkannya', async () => {
    const { rute } = server({ [DESEMBER]: sebulan([], target) })
    const halaman = await buka('/kalender')
    const teks = () => halaman.get('[data-bagian="target"]').text().replace(/\s+/g, ' ')

    expect(teks()).toBe('1 dari 2 episode minggu ini (s.d. 3 Januari 2027)')

    rute[DESEMBER] = sebulan([], { ...target, periode: 'bulan', terbit: 2 })
    await useKalenderStore().muatPapan()
    await flushPromises()
    expect(teks()).toBe('2 dari 2 episode bulan ini (s.d. 3 Januari 2027)')
    expect(halaman.text()).not.toContain('%')
  })
})

describe('notifikasi momen, target, dan tonggak', () => {
  it('merangkai ketiga jenis dengan tautannya', async () => {
    const notifikasi = (id: number, jenis: string, isi: object) => ({
      id: u(id),
      jenis,
      data: isi,
      dibaca_pada: null,
      dibuat_pada: meta.data_sampai,
    })
    const items = [
      notifikasi(1, 'momen_dekat', {
        nama: 'Imlek',
        tanggal: '2027-02-06',
        hari_lagi: 30,
        perkiraan: true,
      }),
      notifikasi(2, 'momen_dekat', {
        nama: 'Natal',
        tanggal: '2026-12-25',
        hari_lagi: 0,
        perkiraan: false,
      }),
      notifikasi(3, 'target_belum', {
        periode: 'minggu',
        target: 2,
        terbit: 0,
        sampai: '2027-01-03',
      }),
      notifikasi(4, 'tonggak_subscriber', { jumlah: 10000 }),
    ]
    server({
      'GET /notifikasi?halaman=1': data({
        items,
        halaman: 1,
        total_halaman: 1,
        total: 4,
        belum_dibaca: 4,
      }),
    })
    const halaman = await buka('/notifikasi')

    expect(halaman.text()).toContain('Imlek jatuh pada 6 Februari 2027 (perkiraan).')
    expect(halaman.text()).toContain('Masih 30 hari saat pengingat dibuat')
    expect(halaman.text()).toContain('Natal jatuh pada 25 Desember 2026. Pengingat dibuat pada')
    expect(halaman.text()).toContain('Target mingguan: 0 dari 2 episode')
    expect(halaman.text()).toContain('sampai 3 Januari 2027')
    expect(halaman.text()).toContain('mencapai 10.000 subscriber')
    expect(halaman.findAll('li .tombol-baris a').map((a) => a.attributes('href'))).toEqual([
      '/kalender',
      '/kalender',
      '/kalender',
      '/',
    ])
  })
})
