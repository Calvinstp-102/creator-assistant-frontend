import { modulSaya, u } from '../../../uji'
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '../../../global/app.vue'
import { angkaDiTeks } from '../components/teksDraf'
import { buatRouter } from '../../../global/routes'
import { useAkunStore } from '../../akun/stores/akun'
import { useDrafStore } from '../stores/draf'
import { useKalenderStore } from '../../rencana/stores/kalender'

const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
const orang = {
  id: u(1),
  nama: 'Ani',
  email: 'ani@example.com',
  zona_waktu: 'Asia/Jakarta',
  perlu_setuju: false,
  versi_ketentuan: 1,
}
const episode = (id: number, judul: string) => ({
  id: u(id),
  judul,
  jadwal_pada: '2026-12-31',
  status: 'ide',
  terbit_pada: null,
  video_id: null,
  tahap: [],
})

type Jawaban = [number, object?]
const data = (isi: unknown): Jawaban => [200, { data: isi, meta }]

const kuota = { harian: { terpakai: 2, batas: 30 }, bulanan: { terpakai: 10, batas: 200 } }
const batas = {
  judul: 100,
  deskripsi: 5000,
  instagram: 2200,
  tiktok: 2200,
  threads: 500,
  x: 10,
  whatsapp: 700,
}
const kerangka = {
  bahan: { ada_tamu: true, topik: 'Belajar memasak rendang', tamu: 'Budi' },
  isi: {
    pembuka: 'Halo <b>semua</b>',
    bagian: [{ judul: 'Awal', poin: ['Sejak 2019', 'Modal 3.000 rupiah'] }],
    penutup: 'Sampai jumpa',
    daftar: ['Kenapa rendang?'],
  },
  angka_dicek: ['3000'],
  dibuat_pada: meta.data_sampai,
}
const paket = {
  bahan: { catatan: 'Catatan yang cukup panjang untuk paket', ada_transkrip: false },
  isi: {
    judul: ['Rahasia rendang', 'Judul dua', 'Judul tiga'],
    deskripsi: 'Ada 5 bumbu',
    catatan_episode: 'Catatan',
    caption: {
      instagram: 'ig',
      tiktok: 'tt',
      threads: 'th',
      x: 'rendang 🔥🔥',
      whatsapp: 'wa',
    },
  },
  angka_dicek: ['5'],
  dibuat_pada: meta.data_sampai,
}
const keadaan = (lain: object = {}) =>
  data({ kerangka: null, paket: null, batas, tersedia: true, kuota, ...lain })

function server(lain: Record<string, Jawaban> = {}) {
  const rute: Record<string, Jawaban> = {
    'GET /saya': data(orang),
    'GET /modul': data(modulSaya()),
    'GET /kalender/tertunggak': data({ items: [], terpotong: false }),
    'GET /notifikasi?halaman=1': data({
      items: [],
      halaman: 1,
      total_halaman: 1,
      total: 0,
      belum_dibaca: 0,
    }),
    'GET /kalender?halaman=1': data({
      items: [episode(7, 'Episode tujuh'), episode(8, 'Episode delapan')],
      halaman: 1,
      total_halaman: 1,
      total: 2,
    }),
    'GET /kalender/bulan?bulan=2027-01': data({
      items: [],
      terpotong: false,
      momen: [],
      target: null,
    }),
    'GET /kalender/bulan?bulan=2026-12': data({
      items: [],
      terpotong: false,
      momen: [],
      target: null,
    }),
    'GET /kalender/bulan?bulan=2027-02': data({
      items: [],
      terpotong: false,
      momen: [],
      target: null,
    }),
    [`GET /kalender/${u(7)}`]: data(episode(7, 'Episode tujuh')),
    [`GET /kalender/${u(8)}`]: data(episode(8, 'Episode delapan')),
    [`GET /kalender/${u(7)}/tahap`]: data({ items: [] }),
    [`GET /kalender/${u(8)}/tahap`]: data({ items: [] }),
    [`GET /kalender/${u(7)}/draf`]: keadaan(),
    [`GET /kalender/${u(8)}/draf`]: keadaan(),
    ...lain,
  }
  const kiriman: Record<string, unknown> = {}
  const panggilan: string[] = []
  vi.stubGlobal('fetch', (async (alamat, pilihan) => {
    const kunci = `${pilihan?.method} ${String(alamat).replace('/api', '')}`
    if (kunci === 'GET /csrf') return new Response(null, { status: 204 })
    panggilan.push(kunci)
    if (typeof pilihan?.body === 'string') kiriman[kunci] = JSON.parse(pilihan.body)
    const [status, isi] = rute[kunci] ?? [500, { kode: 'x', pesan: 'Server sibuk.' }]
    return new Response(status === 204 ? null : JSON.stringify(isi), { status })
  }) satisfies typeof fetch)
  return { rute, kiriman, panggilan }
}

async function buka() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = buatRouter(createMemoryHistory())
  await router.push(`/episode/${u(7)}`)
  const halaman = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  const detail = async (urutan = 0) => {
    await router.push(`/episode/${u(7 + urutan)}`)
    await flushPromises()
  }
  const isian = (pemilih: string) => halaman.get<HTMLTextAreaElement>(pemilih).element.value
  const kirim = async (form: string) => {
    await halaman.get(`[data-form="${form}"]`).trigger('submit')
    await flushPromises()
  }
  const klik = async (pemilih: string) => {
    await halaman.get(pemilih).trigger('click')
    await flushPromises()
  }
  return { halaman, detail, isian, kirim, klik }
}

let disalin: string[] = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00Z') })
  disalin = []
  vi.stubGlobal('navigator', {
    ...navigator,
    clipboard: { writeText: async (teks: string) => void disalin.push(teks) },
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('angka yang perlu dicek', () => {
  it('tidak cocok dengan bagian angka lain', () => {
    expect(angkaDiTeks('Harga 3.000, naik 1,5 kali di 2025', ['3000', '5', '20', '1,5'])).toEqual([
      '3000',
      '1,5',
    ])
  })
})

describe('ubahan tidak hilang', () => {
  const habis: Jawaban = [401, { kode: 'belum_masuk', pesan: 'Silakan masuk.' }]
  const ubahServer = { ...kerangka, isi: { ...kerangka.isi, pembuka: 'Dari perangkat lain' } }

  it('sesi habis saat Simpan: draf dan transkrip tetap ada untuk akun yang sama', async () => {
    server({
      [`GET /kalender/${u(7)}/draf`]: keadaan({ kerangka }),
      [`PUT /kalender/${u(7)}/draf/kerangka`]: habis,
      'POST /login': data(orang),
    })
    const { halaman, kirim } = await buka()
    await halaman.get('[name="pembuka"]').setValue('Ubahan saya')
    await halaman.get('[name="transkrip"]').setValue('obrolan')
    await kirim('isi-kerangka')

    expect(halaman.text()).toContain('Masuk lagi dengan akun yang sama')
    expect(useDrafStore().belumDisimpan).toBe(true)

    await useAkunStore().masuk('ani@example.com', 'x')
    await flushPromises()
    const entri = useDrafStore().daftar[u(7)]!
    expect(entri.kerangka?.pembuka).toBe('Ubahan saya')
    expect(entri.form.transkrip).toBe('obrolan')
    expect(entri.galat.kerangka).toBe('')
    halaman.unmount()
  })

  it('akun lain yang masuk sesudah sesi habis tidak mendapat isinya', async () => {
    server()
    const { halaman } = await buka()
    await halaman.get('[name="transkrip"]').setValue('rahasia')

    useAkunStore().pengguna = null
    await flushPromises()
    expect(useDrafStore().daftar[u(7)]?.form.transkrip).toBe('rahasia')
    useAkunStore().pengguna = { ...orang, id: u(2) }
    await flushPromises()
    expect(useDrafStore().daftar).toEqual({})
    halaman.unmount()
  })

  it.each([
    ['keluar', [204] as Jawaban],
    ['keluar saat sesi habis', habis],
  ])('%s membuang draf', async (_, jawaban) => {
    server({ 'POST /logout': jawaban })
    const { halaman } = await buka()
    await halaman.get('[name="transkrip"]').setValue('rahasia')

    await useAkunStore()
      .keluar()
      .catch(() => {})
    await flushPromises()
    expect(useDrafStore().daftar).toEqual({})
    halaman.unmount()
  })

  it.each([
    ['pakai-lokal', 'Ubahan saya', true],
    ['pakai-server', 'Dari perangkat lain', false],
  ])('server berubah: menunggu pilihan (%s)', async (aksi, hasil, belum) => {
    const { rute } = server({ [`GET /kalender/${u(7)}/draf`]: keadaan({ kerangka }) })
    const { halaman, detail, isian, klik } = await buka()
    await halaman.get('[name="pembuka"]').setValue('Ubahan saya')

    rute[`GET /kalender/${u(7)}/draf`] = keadaan({ kerangka: ubahServer })
    await detail(1)
    await detail(0)
    expect(isian('[name="pembuka"]')).toBe('Ubahan saya')
    const simpan = () =>
      halaman.get('[data-form="isi-kerangka"] button[type="submit"]').attributes('disabled')
    expect(simpan()).toBeDefined()

    await klik(`[data-aksi="${aksi}"]`)
    expect(isian('[name="pembuka"]')).toBe(hasil)
    expect(halaman.find('[data-uji="bentrok"]').exists()).toBe(false)
    expect(useDrafStore().belumDisimpan).toBe(belum)
    halaman.unmount()
  })

  it('muat ulang gagal: isi tetap tampil dan tutup tab tetap ditahan', async () => {
    const { rute } = server({ [`GET /kalender/${u(7)}/draf`]: keadaan({ kerangka }) })
    const { halaman, detail, isian } = await buka()
    await halaman.get('[name="pembuka"]').setValue('Ubahan saya')

    rute[`GET /kalender/${u(7)}/draf`] = [500, { kode: 'x', pesan: 'Server sibuk.' }]
    await detail(1)
    await detail(0)
    expect(halaman.text()).toContain('Server sibuk.')
    expect(isian('[name="pembuka"]')).toBe('Ubahan saya')
    const tutup = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(tutup)
    expect(tutup.defaultPrevented).toBe(true)
    halaman.unmount()
  })

  it('episode dihapus: entrinya dibuang', async () => {
    server({ [`DELETE /kalender/${u(7)}`]: [204] })
    const { halaman } = await buka()
    await halaman.get('[name="transkrip"]').setValue('obrolan')

    await useKalenderStore().hapus(u(7))
    await flushPromises()
    expect(useDrafStore().daftar[u(7)]).toBeUndefined()
    expect(useDrafStore().belumDisimpan).toBe(false)
    halaman.unmount()
  })

  it('selama membuat, isian dan tombol Simpan serta Buat terkunci', async () => {
    server({ [`GET /kalender/${u(7)}/draf`]: keadaan({ kerangka, paket }) })
    const { halaman } = await buka()
    await halaman.get('[name="pembuka"]').setValue('Ubahan saya')

    useDrafStore().membuat = { id: u(7), jenis: 'paket' }
    await flushPromises()
    for (const nama of ['pembuka', 'topik', 'catatan', 'transkrip']) {
      expect(halaman.get(`[name="${nama}"]`).attributes('readonly')).toBeDefined()
    }
    for (const tombol of halaman.findAll('[data-form] button[type="submit"]')) {
      if (tombol.text().match(/Simpan ubahan|Buat/)) {
        expect(tombol.attributes('disabled')).toBeDefined()
      }
    }
    halaman.unmount()
  })
})

describe('kerangka', () => {
  it('tampil sebagai teks, jadi isian saat diklik, Esc kembali dan menandai ubahan', async () => {
    server({ [`GET /kalender/${u(7)}/draf`]: keadaan({ kerangka }) })
    const { halaman, klik } = await buka()
    const isian = halaman.get('[name="pembuka"]')
    const wadah = isian.element.closest('.bidang')!
    const tombol = wadah.querySelector<HTMLButtonElement>('[data-aksi="baca"]')!
    const tersembunyi = () => isian.element.closest<HTMLElement>('label')!.parentElement!
    expect(tersembunyi().style.display).toBe('none')

    await new DOMWrapper(tombol).trigger('click')
    await flushPromises()
    expect(tersembunyi().style.display).toBe('')
    expect(tombol.style.display).toBe('none')

    await isian.setValue('Hai')
    await isian.trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(tersembunyi().style.display).toBe('none')
    expect(tombol.textContent).toContain('Hai')
    expect(wadah.textContent).toContain('Belum disimpan')
    await klik('[data-aksi="salin-semua"]')
    expect(disalin[0]).toContain('Hai')
    halaman.unmount()
  })

  it('layar rekam menampilkan satu kartu per kalimat, poin, dan pertanyaan', async () => {
    server({ [`GET /kalender/${u(7)}/draf`]: keadaan({ kerangka }) })
    const { halaman, klik } = await buka()
    await halaman.get('[name="pembuka"]').setValue('Halo semua. Apa kabar?')
    await klik('[data-aksi="rekam"]')

    // Di body, bukan di dalam bangku yang disembunyikan di layar sempit.
    const layar = new DOMWrapper(document.querySelector('dialog')!)
    expect(layar.element.parentElement).toBe(document.body)
    const maju = async () => {
      await layar.get('[data-aksi="maju-kartu"]').trigger('click')
      await flushPromises()
    }
    expect(layar.text()).toContain('1 dari 6')
    expect(layar.get('p').text()).toBe('Halo semua.')

    await layar.trigger('keydown', { key: 'ArrowLeft' })
    expect(layar.get('p').text()).toBe('Halo semua.')
    await maju()
    await layar.trigger('keydown', { key: 'ArrowRight' })
    expect(layar.get('p').text()).toBe('Sejak 2019')
    await maju()
    expect(layar.text()).toContain('cek angka ini: 3000')

    await layar.get('[data-aksi="tutup-rekam"]').trigger('click')
    expect(document.querySelector('dialog')).toBeNull()
    expect(halaman.text()).toContain('Ada ubahan yang belum disimpan.')
    halaman.unmount()
  })
  it('tanpa tamu dan daftar kosong: bagian daftar disembunyikan', async () => {
    const bahan = { ...kerangka.bahan, ada_tamu: false, tamu: null }
    const tanpa = { ...kerangka, bahan, isi: { ...kerangka.isi, daftar: [] } }
    server({ [`GET /kalender/${u(7)}/draf`]: keadaan({ kerangka: tanpa }) })
    const { halaman, klik } = await buka()

    expect(halaman.find('[name="daftar"]').exists()).toBe(false)
    await klik('[data-aksi="salin-semua"]')
    expect(disalin[0]).toContain('Penutup')
    expect(disalin[0]).not.toContain('Poin bahasan')
    halaman.unmount()
  })
  it('membuat, menyunting, menyimpan, dan menyalin sebagai teks biasa', async () => {
    const { kiriman } = server({
      [`POST /kalender/${u(7)}/draf/kerangka`]: keadaan({ kerangka }),
      [`PUT /kalender/${u(7)}/draf/kerangka`]: keadaan({
        kerangka: { ...kerangka, isi: { ...kerangka.isi, pembuka: 'Hai' } },
      }),
    })
    const { halaman, isian, kirim, klik } = await buka()

    expect(halaman.get('[data-uji="kuota-draf"]').text()).toContain('28 dari')
    await halaman.get('[name="topik"]').setValue('Belajar memasak rendang')
    await halaman.get('[name="tamu"]').setValue('Budi')
    await kirim('kerangka')
    expect(kiriman[`POST /kalender/${u(7)}/draf/kerangka`]).toEqual({
      ada_tamu: true,
      topik: 'Belajar memasak rendang',
      tamu: 'Budi',
    })
    expect(isian('[name="pembuka"]')).toBe('Halo <b>semua</b>')
    expect(halaman.find('[data-form="isi-kerangka"] b').exists()).toBe(false)
    expect(halaman.text()).toContain('Pertanyaan untuk tamu')
    expect(halaman.text()).toContain('cek angka ini: 3000')

    await klik('[data-aksi="salin-semua"]')
    expect(disalin[0]).toContain('Awal\n- Sejak 2019\n- Modal 3.000 rupiah')
    expect(disalin[0]).toContain('Pertanyaan untuk tamu\n1. Kenapa rendang?')

    await halaman.get('[name="pembuka"]').setValue('Hai')
    await halaman.get('[name="daftar"]').setValue('Satu\n\nDua\n')
    expect(halaman.text()).toContain('Ada ubahan yang belum disimpan.')
    await kirim('isi-kerangka')
    expect(kiriman[`PUT /kalender/${u(7)}/draf/kerangka`]).toMatchObject({
      isi: { pembuka: 'Hai', daftar: ['Satu', 'Dua'] },
    })
    expect(halaman.text()).not.toContain('Ada ubahan yang belum disimpan.')
  })

  it('meminta konfirmasi sebelum menimpa; gagal tidak menghilangkan ubahan', async () => {
    const { panggilan } = server({
      [`GET /kalender/${u(7)}/draf`]: keadaan({ kerangka }),
      [`POST /kalender/${u(7)}/draf/kerangka`]: [503, { kode: 'draf_gagal', pesan: 'x' }],
    })
    const { halaman, isian, kirim, klik } = await buka()
    const post = () => panggilan.filter((p) => p.startsWith('POST')).length

    await halaman.get('[name="pembuka"]').setValue('Ubahan saya')
    await kirim('kerangka')
    expect(post()).toBe(0)
    await klik('[data-aksi="timpa"]')
    expect(post()).toBe(1)
    expect(halaman.text()).toContain('Draf sebelumnya, bila ada, tidak berubah.')
    expect(isian('[name="pembuka"]')).toBe('Ubahan saya')
  })
})

describe('paket terbit', () => {
  it('menghitung huruf, menandai kelebihan dan angka, menyalin, dan memakai judul', async () => {
    const { kiriman } = server({
      [`GET /kalender/${u(7)}/draf`]: keadaan({ paket }),
      [`PATCH /kalender/${u(7)}`]: data(episode(7, 'Rahasia rendang')),
    })
    const { halaman, klik } = await buka()
    const bidang = (kunci: string) =>
      halaman.get(`[data-bidang="${kunci}"]`).text().replace(/\s+/g, ' ')

    // "rendang " 8 huruf; di X tiap emoji dihitung dua.
    const hitung = (kunci: string) =>
      halaman.get(`[data-saluran="${kunci}"] .mono`).text().replace(/\s+/g, ' ')
    expect(hitung('judul')).toMatch(/^\d+ pilihan$/)
    expect(hitung('x')).toBe('▲ 12 / 10')
    expect(hitung('catatan_episode')).toMatch(/^\d+ huruf$/)
    expect(bidang('x')).toContain('12 / 10 huruf')
    expect(bidang('x')).toContain('kelebihan 2 huruf')
    expect(bidang('deskripsi')).toContain('cek angka ini: 5')
    expect(bidang('instagram')).not.toContain('cek angka')

    await klik('[aria-label="Salin Caption X"]')
    expect(disalin).toEqual(['rendang 🔥🔥'])

    await klik('[aria-label="Pakai judul ini: Judul 1"]')
    expect(kiriman[`PATCH /kalender/${u(7)}`]).toEqual({ judul: 'Rahasia rendang' })
    expect(halaman.get('#judul-episode').text()).toContain('Rahasia rendang')
    expect(halaman.text()).toContain('Judul episode diganti.')
  })

  it('transkrip tetap ada bila gagal dan setelah ganti episode; akun baru mengosongkan', async () => {
    const { kiriman } = server({
      [`POST /kalender/${u(7)}/draf/paket`]: [429, { kode: 'kuota_habis', pesan: 'x' }],
    })
    const { halaman, detail, isian, kirim } = await buka()

    await halaman.get('[name="transkrip"]').setValue('é isi obrolan')
    expect(halaman.text()).toContain('14 / 90.000 byte')
    await kirim('paket')
    expect(kiriman[`POST /kalender/${u(7)}/draf/paket`]).toEqual({
      catatan: null,
      transkrip: 'é isi obrolan',
    })
    expect(halaman.text()).toContain('Kuota (bersama Tanya) sudah habis.')
    expect(isian('[name="transkrip"]')).toBe('é isi obrolan')

    await detail(1)
    expect(isian('[name="transkrip"]')).toBe('')
    await detail(0)
    expect(isian('[name="transkrip"]')).toBe('é isi obrolan')

    const tutup = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(tutup)
    expect(tutup.defaultPrevented).toBe(true)

    useAkunStore().pengguna = { ...orang, id: u(2) }
    await flushPromises()
    expect(useDrafStore().daftar).toEqual({})
    halaman.unmount()
  })

  it('tidak mengirim transkrip di atas batas dan tidak bisa ganda', async () => {
    const { panggilan } = server({ [`POST /kalender/${u(7)}/draf/paket`]: keadaan({ paket }) })
    const { halaman, kirim } = await buka()
    const post = () => panggilan.filter((p) => p.startsWith('POST')).length

    await halaman.get('[name="transkrip"]').setValue('a'.repeat(90_001))
    await kirim('paket')
    expect(post()).toBe(0)

    await halaman.get('[name="transkrip"]').setValue('cukup')
    void halaman.get('[data-form="paket"]').trigger('submit')
    void halaman.get('[data-form="paket"]').trigger('submit')
    await flushPromises()
    expect(post()).toBe(1)
  })
})
