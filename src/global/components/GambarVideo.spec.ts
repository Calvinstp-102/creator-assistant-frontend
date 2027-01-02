import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import GambarVideo from './GambarVideo.vue'

const ALAMAT = 'https://i.ytimg.com/vi/abc/mqdefault.jpg'
const TAUTAN = 'https://www.youtube.com/watch?v=abc'
const pasang = (thumbnail: string | null = ALAMAT, judul: string | null = 'Sambal') =>
  mount(GambarVideo, { props: { thumbnail, tautan: TAUTAN, judul } })

describe('GambarVideo', () => {
  it('bertaut ke video di tab baru, berlabel judul, dan memuat gambar tanpa perujuk', () => {
    const tautan = pasang().get('a')

    expect(tautan.attributes()).toMatchObject({
      href: TAUTAN,
      target: '_blank',
      rel: 'noopener',
      'aria-label': 'Sambal, buka di YouTube',
    })
    expect(tautan.get('img').attributes()).toMatchObject({
      src: ALAMAT,
      alt: '',
      width: '128',
      height: '72',
      loading: 'lazy',
      referrerpolicy: 'no-referrer',
    })
    expect(tautan.text()).toBe('')
  })

  it('tetap berlabel saat judul sudah dikosongkan', () => {
    expect(pasang(ALAMAT, null).get('a').attributes('aria-label')).toBe(
      'Video tanpa judul, buka di YouTube',
    )
  })

  it('menyisakan kotak bertaut tanpa gambar bila alamatnya tidak ada', () => {
    const gambar = pasang(null)

    expect(gambar.find('img').exists()).toBe(false)
    expect(gambar.get('a').attributes('href')).toBe(TAUTAN)
  })

  it('mengosongkan kotak saat gambar gagal dimuat, lalu mencoba alamat baru', async () => {
    const gambar = pasang()

    await gambar.get('img').trigger('error')
    expect(gambar.find('img').exists()).toBe(false)

    await gambar.setProps({ thumbnail: `${ALAMAT}?baru` })
    expect(gambar.get('img').attributes('src')).toBe(`${ALAMAT}?baru`)
  })
})
