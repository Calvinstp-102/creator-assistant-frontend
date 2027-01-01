// Pengaturan > Modul (milik sendiri) dan Kelola modul dan menu (pengelola).
import { MENU, modulSaya, u } from '.'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
const pengaturan = {
  hari_tanpa_upload: 9,
  email_laporan: false,
  email_pengingat: false,
  email_kanal_terputus: false,
  target_jumlah: 3,
  target_periode: 'bulan',
  ingatkan_momen: false,
}

type Jawaban = [number, object]
const data = (isi: unknown): Jawaban => [200, { data: isi, meta }]
const gagal: Jawaban = [422, { kode: 'tidak_valid', pesan: 'Kode sudah dipakai.' }]

/** Semua modul seperti GET /kelola/modul, ditambah satu yang belum punya folder. */
const kelolaModul = (lain: object = {}) => ({
  modul: [
    ...modulSaya().modul.map(({ id, kode, nama, wajib, butuh }, urut) => ({
      id,
      kode,
      nama,
      wajib,
      butuh,
      aktif: true,
      bawaan: true,
      urut,
      ...(kode === 'tanya' ? lain : {}),
    })),
    {
      id: u(950),
      kode: 'kolaborasi',
      nama: 'Kolaborasi',
      wajib: false,
      butuh: null,
      aktif: true,
      bawaan: false,
      urut: 9,
    },
  ],
})
const kelolaMenu = () => ({
  menu: [
    ...modulSaya().menu.map((m, urut) => ({
      ...m,
      aktif: true,
      urut,
      anak: m.anak.map((a, i) => ({ ...a, aktif: true, urut: i })),
    })),
    {
      id: u(1100),
      nama: 'Kolaborasi',
      alamat: '/kolaborasi',
      ikon: null,
      modul: 'kolaborasi',
      aktif: true,
      urut: 9,
      anak: [],
    },
  ],
})

function server(pengelola: boolean, lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya({ pengelola })),
    'GET /pengaturan': data(pengaturan),
    'GET /kelola/modul': data(kelolaModul()),
    'GET /kelola/menu': data(kelolaMenu()),
    ...lain,
  }
  const minta: string[] = []
  const kiriman: { kunci: string; isi: unknown }[] = []
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    minta.push(kunci)
    if (pilihan?.method !== 'GET')
      kiriman.push({ kunci, isi: pilihan?.body ? JSON.parse(String(pilihan.body)) : undefined })
    const [status, isi] = rute[kunci] ?? [500, { kode: 'x', pesan: 'Server sibuk.' }]
    return new Response(JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  return { rute, minta, kiriman }
}

async function buka(alamat: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(alamat)
  const halaman = mount(App, { attachTo: document.body, global: { plugins: [pinia, router] } })
  await flushPromises()
  const klik = async (pemilih: string) => {
    await halaman.get(pemilih).trigger('click')
    await flushPromises()
  }
  const sakelar = async (pemilih: string, nilai: boolean) => {
    await halaman.get(pemilih).setValue(nilai)
    await flushPromises()
    return (halaman.get(pemilih).element as HTMLInputElement).checked
  }
  const kirim = async (form: string) => {
    await halaman.get(`[data-form="${form}"]`).trigger('submit')
    await flushPromises()
  }
  const menu = () => halaman.findAll('nav.atas .butir').map((b) => b.text())
  return { halaman, router, klik, sakelar, kirim, menu }
}

enableAutoUnmount(afterEach)
beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=uji'
})
afterEach(() => vi.unstubAllGlobals())

const idModul = (kode: string) => modulSaya().modul.find((m) => m.kode === kode)!.id

describe('Pengaturan, Modul', () => {
  it('mematikan modul sendiri: menu dan isiannya langsung hilang, datanya disebut aman', async () => {
    const { kiriman } = server(false, {
      [`PUT /modul/${idModul('rencana')}`]: data(modulSaya({ mati: ['rencana'] })),
    })
    const { halaman, sakelar, menu } = await buka('/pengaturan')
    expect(halaman.get('[data-bagian="modul"]').text()).toContain('tidak menghapus data')
    expect(halaman.find('[name="hari_tanpa_upload"]').exists()).toBe(true)

    expect(await sakelar('[name="modul_rencana"]', false)).toBe(false)

    expect(kiriman).toEqual([{ kunci: `PUT /modul/${idModul('rencana')}`, isi: { aktif: false } }])
    expect(menu()).toEqual(['Beranda', 'Kanal', 'Tanya'])
    expect(halaman.find('[name="hari_tanpa_upload"]').exists()).toBe(false)
    expect(halaman.get('[data-bagian="modul"]').text()).toContain(
      'Belum jalan karena modul Jadwal sedang mati.',
    )
  })

  it('menyalakan Laporan memuat loncengnya', async () => {
    const { rute, minta } = server(false, {
      [`PUT /modul/${idModul('laporan')}`]: data(modulSaya()),
    })
    rute['GET /modul'] = data(modulSaya({ mati: ['laporan'] }))
    const { halaman, sakelar } = await buka('/pengaturan')
    expect(minta).not.toContain('GET /notifikasi?halaman=1')

    await sakelar('[name="modul_laporan"]', true)
    expect(halaman.find('header a[href="/notifikasi"]').exists()).toBe(true)
    expect(minta.filter((m) => m === 'GET /notifikasi?halaman=1')).toHaveLength(1)
  })

  it('gagal disimpan: sakelar kembali, ada pesan', async () => {
    server(false)
    const { halaman, sakelar, menu } = await buka('/pengaturan')

    expect(await sakelar('[name="modul_tanya"]', false)).toBe(true)
    expect(halaman.get('[data-bagian="modul"] [role="alert"]').text()).toBe(
      'Modul Tanya belum diubah. Server sibuk.',
    )
    expect(menu()).toContain('Tanya')
  })

  it('modul wajib dan yang dimatikan pengelola tidak bisa diubah', async () => {
    const { rute } = server(false)
    rute['GET /modul'] = data(modulSaya({ matiSemua: ['tanya'] }))
    const { halaman } = await buka('/pengaturan')

    for (const kode of ['akun', 'kanal', 'tanya'])
      expect(halaman.get(`[name="modul_${kode}"]`).attributes('disabled'), kode).toBeDefined()
    expect(halaman.get('[name="modul_laporan"]').attributes('disabled')).toBeUndefined()
    expect(halaman.text()).toContain('Sedang dimatikan pengelola untuk semua akun.')
  })
})

describe('Kelola modul dan menu', () => {
  it('bukan pengelola: tidak ada tautannya, alamatnya dialihkan, API-nya tidak dipanggil', async () => {
    const { minta } = server(false)
    const { halaman, router } = await buka('/pengaturan/kelola')

    expect(router.currentRoute.value.path).toBe('/pengaturan')
    expect(halaman.find('a[href="/pengaturan/kelola"]').exists()).toBe(false)
    expect(minta.filter((m) => m.includes('/kelola'))).toEqual([])
  })

  it('pengelola membukanya dari Pengaturan; yang tanpa halaman ditandai', async () => {
    server(true)
    const { halaman, router, klik } = await buka('/pengaturan')
    await klik('a[href="/pengaturan/kelola"]')
    expect(router.currentRoute.value.path).toBe('/pengaturan/kelola')

    const bertanda = (pemilih: string) =>
      halaman
        .findAll(pemilih)
        .filter((b) => b.text().includes('Halaman belum ada'))
        .map((b) => b.get('b').text())
    expect(bertanda('[data-modul]')).toEqual(['Kolaborasi'])
    expect(bertanda('[data-menu]')).toEqual(['Kolaborasi'])
    expect(halaman.findAll('[data-menu]')).toHaveLength(MENU.length + 7 + 1)
    expect(halaman.text()).toContain('tidak menghapus data')
  })

  it('mematikan modul untuk semua akun, dan menu di kepala ikut berubah', async () => {
    const { rute, kiriman } = server(true, {
      [`PATCH /kelola/modul/${idModul('tanya')}`]: data(kelolaModul({ aktif: false })),
    })
    const { halaman, sakelar, menu } = await buka('/pengaturan/kelola')
    expect(
      halaman.get('[data-modul="akun"] [data-aksi="modul-aktif"]').attributes('disabled'),
    ).toBeDefined()
    rute['GET /modul'] = data(modulSaya({ pengelola: true, matiSemua: ['tanya'] }))

    expect(await sakelar('[data-modul="tanya"] [data-aksi="modul-aktif"]', false)).toBe(false)
    expect(kiriman).toEqual([
      { kunci: `PATCH /kelola/modul/${idModul('tanya')}`, isi: { aktif: false } },
    ])
    expect(menu()).not.toContain('Tanya')
  })

  it('menambah modul; galat server tampil di dialog yang tetap terbuka', async () => {
    const { rute, kiriman } = server(true, { 'POST /kelola/modul': gagal })
    const { halaman, klik, kirim } = await buka('/pengaturan/kelola')
    await klik('[data-aksi="tambah-modul"]')
    await halaman.get('dialog [name="nama"]').setValue('Arsip')
    await halaman.get('dialog [name="kode"]').setValue('arsip')
    await kirim('modul')
    expect(halaman.get('dialog [role="alert"]').text()).toBe('Kode sudah dipakai.')

    rute['POST /kelola/modul'] = [201, { data: kelolaModul(), meta }]
    await kirim('modul')
    expect(halaman.find('dialog').exists()).toBe(false)
    expect(kiriman.at(-1)!.isi).toEqual({ kode: 'arsip', nama: 'Arsip' })
  })

  it('menghapus modul tambahan sesudah konfirmasi; modul bawaan tidak bisa', async () => {
    const { minta, kiriman } = server(true, {
      [`DELETE /kelola/modul/${u(950)}`]: data({ modul: kelolaModul().modul.slice(0, -1) }),
    })
    const { halaman, klik } = await buka('/pengaturan/kelola')
    expect(halaman.findAll('[data-aksi="hapus-modul"]')).toHaveLength(1)

    await klik('[data-aksi="hapus-modul"]')
    expect(kiriman).toEqual([])
    await klik('dialog [data-aksi="ya"]')
    expect(halaman.find('[data-modul="kolaborasi"]').exists()).toBe(false)
    expect(minta.filter((m) => m === 'GET /kelola/menu')).toHaveLength(2)
  })

  it('menambah sub menu dan kepala kelompok dengan isian yang benar', async () => {
    const { kiriman } = server(true, { 'POST /kelola/menu': [201, { data: kelolaMenu(), meta }] })
    const { halaman, klik, kirim } = await buka('/pengaturan/kelola')
    const kanal = kelolaMenu().menu[1]!

    await klik('[aria-label="Tambah sub menu di Kanal"]')
    expect(halaman.get<HTMLSelectElement>('[name="induk"]').element.value).toBe(kanal.id)
    await halaman.get('dialog [name="nama"]').setValue('Status')
    await halaman.get('[name="modul"]').setValue('kanal')
    await halaman.get('[name="alamat"]').setValue('/status')
    await kirim('menu')

    await klik('[data-aksi="tambah-menu"]')
    await halaman.get('dialog [name="nama"]').setValue('Lain')
    await halaman.get('[name="jenis"]').setValue('kelompok')
    await halaman.get('[name="ikon"]').setValue('atur')
    expect(halaman.find('[name="alamat"]').exists()).toBe(false)
    await kirim('menu')

    expect(kiriman.map((k) => k.isi)).toEqual([
      { nama: 'Status', induk_id: kanal.id, modul: 'kanal', alamat: '/status', ikon: null },
      { nama: 'Lain', induk_id: null, modul: null, alamat: null, ikon: 'atur' },
    ])
  })

  it('mengurutkan lewat tombol, fokusnya tetap; yang paling atas tidak dikirim', async () => {
    const { rute, kiriman } = server(true)
    const { halaman, klik } = await buka('/pengaturan/kelola')
    const isi = kelolaMenu()
    const anak = isi.menu[1]!.anak
    const baris = (i: number) => `[data-menu="${anak[i]!.id}"]`

    await klik(`${baris(0)} [data-aksi="naik"]`)
    expect(kiriman).toEqual([])

    const urutan = [anak[1]!, anak[0]!, anak[2]!]
    isi.menu[1]!.anak = urutan
    rute['PUT /kelola/menu/urutan'] = data(isi)
    await klik(`${baris(0)} [data-aksi="turun"]`)
    expect(kiriman[0]!.isi).toEqual({
      induk_id: isi.menu[1]!.id,
      urutan: urutan.map((a) => a.id),
    })
    expect(document.activeElement).toBe(halaman.get(`${baris(0)} [data-aksi="turun"]`).element)
    expect(halaman.get('main [role="status"]').text()).toBe('Angka dipindah ke urutan 2 dari 3.')
  })

  it('gagal dimuat per bagian dan bisa dicoba lagi', async () => {
    const { rute } = server(true, {
      'GET /kelola/menu': [403, { kode: 'ditolak', pesan: 'Khusus pengelola.' }],
    })
    const { halaman, klik } = await buka('/pengaturan/kelola')
    expect(halaman.get('[data-bagian="kelola-menu"] [role="alert"]').text()).toBe(
      'Khusus pengelola.',
    )
    expect(halaman.findAll('[data-modul]').length).toBeGreaterThan(0)

    rute['GET /kelola/menu'] = data(kelolaMenu())
    await klik('[data-aksi="ulang-kelola-menu"]')
    expect(halaman.findAll('[data-menu]').length).toBeGreaterThan(0)
  })
})
