// Bentuk mengikuti docs/openapi.yaml.
export interface Meta {
  data_sampai: string
  kecukupan: 'cukup' | 'tipis' | 'kosong'
}

export interface Sukses<T> {
  data: T
  meta: Meta
}

export interface Kesehatan {
  status: 'sehat'
}

export class GalatApi extends Error {
  constructor(
    readonly kode: string,
    pesan: string,
    readonly status: number,
  ) {
    super(pesan)
    this.name = 'GalatApi'
  }
}

type Penjaga<T> = (nilai: unknown) => nilai is T

function objek(nilai: unknown): nilai is Record<string, unknown> {
  return typeof nilai === 'object' && nilai !== null
}

function meta(nilai: unknown): nilai is Meta {
  return (
    objek(nilai) &&
    typeof nilai.data_sampai === 'string' &&
    ['cukup', 'tipis', 'kosong'].includes(nilai.kecukupan as string)
  )
}

function kesehatan(nilai: unknown): nilai is Kesehatan {
  return objek(nilai) && nilai.status === 'sehat'
}

async function ambil<T>(alamat: string, penjaga: Penjaga<T>): Promise<Sukses<T>> {
  const respons = await fetch(`/api${alamat}`, {
    headers: { Accept: 'application/json' },
  }).catch(() => {
    throw new GalatApi('jaringan', 'Server tidak dapat dihubungi.', 0)
  })

  // Proxy atau server mati bisa membalas bukan JSON.
  const isi: unknown = await respons.json().catch(() => null)

  if (!respons.ok) {
    if (objek(isi) && typeof isi.kode === 'string' && typeof isi.pesan === 'string') {
      throw new GalatApi(isi.kode, isi.pesan, respons.status)
    }
    throw new GalatApi('galat_server', 'Server sedang bermasalah.', respons.status)
  }

  if (objek(isi) && penjaga(isi.data) && meta(isi.meta)) {
    return { data: isi.data, meta: isi.meta }
  }
  throw new GalatApi('respons_tidak_dikenal', 'Jawaban server tidak dikenali.', respons.status)
}

export const api = {
  kesehatan: () => ambil('/kesehatan', kesehatan),
}
