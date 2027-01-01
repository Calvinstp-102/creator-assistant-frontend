import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import StatusView from './StatusView.vue'

function jawab(status: number, isi: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(isi, { status })),
  )
}

const buka = () => mount(StatusView, { global: { plugins: [createPinia()] } })

const sehat = JSON.stringify({
  data: { status: 'sehat' },
  meta: { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' },
})

describe('StatusView', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('menampilkan memuat lalu berhasil', async () => {
    jawab(200, sehat)
    const halaman = buka()
    await halaman.vm.$nextTick()

    expect(halaman.text()).toContain('Memeriksa server')
    await flushPromises()
    expect(halaman.text()).toContain('Server sehat')
    expect(fetch).toHaveBeenCalledWith('/api/kesehatan', expect.anything())
  })

  it.each([
    [503, '{"kode":"basis_data_tidak_tersedia","pesan":"Basis data mati."}', 'Basis data mati.'],
    [500, '<html>proxy</html>', 'Server sedang bermasalah.'],
    [200, '{"data":{}}', 'Jawaban server tidak dikenali.'],
  ])('menampilkan gagal untuk respons %i', async (status, isi, pesan) => {
    jawab(status, isi)
    const halaman = buka()
    await flushPromises()

    expect(halaman.get('[role="alert"]').text()).toBe(pesan)
  })

  it('bisa mencoba lagi setelah jaringan putus', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('putus'))),
    )
    const halaman = buka()
    await flushPromises()
    expect(halaman.text()).toContain('Server tidak dapat dihubungi.')

    jawab(200, sehat)
    await halaman.get('button').trigger('click')
    await flushPromises()
    expect(halaman.text()).toContain('Server sehat')
  })
})
