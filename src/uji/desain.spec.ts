import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import kodeAwal from '../../public/tema-awal.js?raw'
import { DESAIN, type Desain } from '../global/tema'

const akar = document.documentElement
const KUNCI_DESAIN = Object.keys(DESAIN) as Desain[]

beforeEach(() => {
  localStorage.clear()
  delete akar.dataset.desain
  delete akar.dataset.tema
  vi.resetModules()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function blokirPenyimpanan() {
  const tolak = () => {
    throw new DOMException('diblokir', 'SecurityError')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(tolak)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(tolak)
}

async function bukaPengaturan() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('{}', { status: 500 })),
  )
  const { default: PengaturanView } = await import('../modules/akun/views/PengaturanView.vue')
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
  })
  const halaman = mount(PengaturanView, { global: { plugins: [createPinia(), router] } })
  await flushPromises()
  return halaman
}

describe('pilihan desain', () => {
  it('memakai Sederhana untuk pengguna baru, dan menawarkan empat desain', async () => {
    const halaman = await bukaPengaturan()
    const tombol = halaman.findAll('[data-desain-pilih]')

    expect(tombol.map((t) => t.text())).toEqual(['Sederhana', 'Pita', 'Koran data', 'Warung pop'])
    expect(akar.dataset.desain).toBe('sederhana')
    expect(halaman.get('[data-desain-pilih="sederhana"]').attributes('aria-pressed')).toBe('true')
  })

  it('memasang dan mengingat desain tanpa mengubah mode', async () => {
    const halaman = await bukaPengaturan()
    await halaman.get('[data-tema-pilih="gelap"]').trigger('click')
    await halaman.get('[data-desain-pilih="warung-pop"]').trigger('click')

    expect(akar.dataset.desain).toBe('warung-pop')
    expect(akar.dataset.tema).toBe('gelap')
    expect(localStorage.getItem('desain')).toBe('warung-pop')
    expect(halaman.get('[data-desain-pilih="warung-pop"]').attributes('aria-pressed')).toBe('true')
    halaman.unmount()

    vi.resetModules()
    delete akar.dataset.desain
    const { desain } = await import('../global/tema')
    expect(desain.value).toBe('warung-pop')
    expect(akar.dataset.desain).toBe('warung-pop')
  })

  // 'klasik' pernah bisa dipilih, jadi masih mungkin tersimpan.
  it.each(['klasik', 'neon', '', 'toString'])(
    'jatuh ke Sederhana untuk nilai lama atau rusak %j',
    async (rusak) => {
      localStorage.setItem('desain', rusak)
      const { desain } = await import('../global/tema')

      expect(desain.value).toBe('sederhana')
      expect(akar.dataset.desain).toBe('sederhana')
    },
  )

  it('tetap bisa dipilih saat penyimpanan diblokir', async () => {
    blokirPenyimpanan()
    const { desain, pilihDesain } = await import('../global/tema')
    expect(desain.value).toBe('sederhana')

    pilihDesain('koran-data')
    expect(akar.dataset.desain).toBe('koran-data')
  })
})

describe('tema-awal.js', () => {
  const jalankan = () => new Function(kodeAwal)()

  it.each(KUNCI_DESAIN)('memasang %s sebelum aplikasi dimuat', (kunci) => {
    localStorage.setItem('desain', kunci)
    localStorage.setItem('tema', 'terang')
    jalankan()

    expect(akar.dataset.desain).toBe(kunci)
    expect(akar.dataset.tema).toBe('terang')
  })

  it('memasang Sederhana untuk nilai rusak atau penyimpanan diblokir', () => {
    for (const nilai of ['klasik', 'neon']) {
      localStorage.setItem('desain', nilai)
      jalankan()
      expect(akar.dataset.desain).toBe('sederhana')
    }

    delete akar.dataset.desain
    blokirPenyimpanan()
    jalankan()
    expect(akar.dataset.desain).toBe('sederhana')
  })
})

const BERKAS = import.meta.glob<string>('../global/tema/*.css', {
  query: '?raw',
  import: 'default',
  eager: true,
})

function token(kunci: Desain): Map<string, string> {
  const css = BERKAS[`../global/tema/${kunci}.css`]!.replace(/\/\*[\s\S]*?\*\//g, '')
  return new Map([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((c) => [c[1]!, c[2]!.trim()]))
}

/** Warna akhir sebuah token pada satu mode, mengikuti var() dan light-dark(). */
function warna(t: Map<string, string>, nilai: string, gelap: boolean): string {
  const rujukan = /^var\(--([\w-]+)\)$/.exec(nilai)
  if (rujukan) return warna(t, t.get(rujukan[1]!)!, gelap)
  const pasangan = /^light-dark\(\s*([^,]+?)\s*,\s*(.+?)\s*\)$/.exec(nilai)
  if (pasangan) return warna(t, pasangan[gelap ? 2 : 1]!, gelap)
  return nilai
}

function terang(hex: string): number {
  expect(hex).toMatch(/^#[0-9a-f]{6}$/i)
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

/** [teks, latar] */
const PASANGAN = [
  ['ink', 'bg'],
  ['ink', 'paper'],
  ['ink', 'soft'],
  ['mut', 'bg'],
  ['mut', 'paper'],
  ['mut', 'soft'],
  ['late', 'bg'],
  ['late', 'paper'],
  ['tapeink', 'tape'],
  ['tapeink', 'tapeline'],
  ['tapemut', 'tape'],
  ['aksen-pita', 'tape'],
  ['di-terang', 'lime'],
  ['di-coral', 'coral'],
  ['bilah-ink', 'bilah-bg'],
  ['menu-ink', 'menu-bg'],
  ['angka-pv-ink', 'angka-pv'],
  ['angka-pv-mut', 'angka-pv'],
  ['angka-ink', 'angka-wt'],
  ['angka-mut', 'angka-wt'],
  ['angka-ink', 'angka-sd'],
  ['angka-mut', 'angka-sd'],
  ['angka-ink', 'angka-ts'],
  ['angka-mut', 'angka-ts'],
] as const

describe('token desain', () => {
  it('lengkap di tiap desain', () => {
    const acuan = [...token('sederhana').keys()].sort()
    expect(acuan.length).toBeGreaterThan(40)
    for (const kunci of KUNCI_DESAIN) {
      expect([...token(kunci).keys()].sort(), kunci).toEqual(acuan)
    }
  })

  it.each(KUNCI_DESAIN.flatMap((k) => [[k, 'terang'] as const, [k, 'gelap'] as const]))(
    'teks %s mode %s berkontras minimal 4,5:1',
    (kunci, mode) => {
      const t = token(kunci)
      const ambil = (nama: string): string => {
        const hasil = warna(t, t.get(nama)!, mode === 'gelap')
        // Latar tembus pandang: yang terlihat latar di belakangnya.
        if (hasil !== 'transparent') return hasil
        return ambil(nama === 'menu-bg' ? 'bilah-bg' : 'bg')
      }
      const kurang = PASANGAN.map(([teks, latar]) => {
        const [a, b] = [terang(ambil(teks)), terang(ambil(latar))]
        const rasio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
        return rasio < 4.5 ? `${teks} di atas ${latar}: ${rasio.toFixed(2)}` : ''
      }).filter(Boolean)

      expect(kurang).toEqual([])
    },
  )
})
