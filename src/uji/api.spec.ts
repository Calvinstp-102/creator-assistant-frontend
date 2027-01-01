import { u } from './'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api as apiAkun } from '../modules/akun/api'
import { api as apiKanal } from '../modules/kanal/api'

const json = (status: number, isi: object) => new Response(JSON.stringify(isi), { status })
const meta = { data_sampai: '2026-12-30T03:00:00+00:00', kecukupan: 'cukup' }
const orang = {
  id: u(1),
  nama: 'A',
  email: 'a@example.com',
  zona_waktu: 'Asia/Jakarta',
  perlu_setuju: false,
  versi_ketentuan: 1,
}

function pasang(...jawaban: (() => Response)[]) {
  const tiruan = vi.fn<typeof fetch>(async () => jawaban.shift()!())
  vi.stubGlobal('fetch', tiruan)
  return tiruan
}

const csrf = (token: string) => () => {
  document.cookie = `XSRF-TOKEN=${token}`
  return new Response(null, { status: 204 })
}

describe('klien', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    document.cookie = 'XSRF-TOKEN=; max-age=0'
  })

  it('mengambil cookie dulu lalu mengirim header CSRF yang sudah didekode', async () => {
    const tiruan = pasang(csrf('abc%3D'), () => json(200, { data: orang, meta }))

    await apiAkun.masuk({ email: orang.email, sandi: 'x' })

    expect(tiruan.mock.calls[0]?.[0]).toBe('/api/csrf')
    expect(tiruan.mock.calls[1]?.[1]).toMatchObject({
      method: 'POST',
      headers: { 'X-XSRF-TOKEN': 'abc=' },
    })
  })

  it('mengulang sekali sesudah 419 dengan token baru', async () => {
    document.cookie = 'XSRF-TOKEN=lama'
    const tiruan = pasang(
      () => json(419, { kode: 'sesi_kedaluwarsa', pesan: 'Sesi berakhir.' }),
      csrf('baru'),
      () => new Response(null, { status: 204 }),
    )

    await apiAkun.keluar()

    expect(tiruan.mock.calls[2]?.[1]).toMatchObject({ headers: { 'X-XSRF-TOKEN': 'baru' } })
  })

  it('tidak mengulang tanpa henti', async () => {
    document.cookie = 'XSRF-TOKEN=lama'
    const tolak = () => json(419, { kode: 'sesi_kedaluwarsa', pesan: 'Sesi berakhir.' })
    pasang(tolak, csrf('baru'), tolak)

    await expect(apiAkun.keluar()).rejects.toMatchObject({ status: 419 })
  })

  it('menolak bentuk kanal yang tidak dikenal', async () => {
    pasang(() => json(200, { data: [{ id: u(1), status: 'aneh' }], meta }))

    await expect(apiKanal.kanal()).rejects.toMatchObject({ kode: 'respons_tidak_dikenal' })
  })
})
