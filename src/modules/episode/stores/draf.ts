import { defineStore } from 'pinia'
import { computed, ref, toRef } from 'vue'
import { GalatApi, pesanGalat } from '../../../global/api'
import {
  api,
  PLATFORM,
  type BahanKerangka,
  type BahanPaket,
  type IsiKerangka,
  type IsiPaket,
  type JenisDraf,
  type KeadaanDraf,
} from '../api'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'

export const MAKS_TRANSKRIP_BYTE = 90_000
export const byte = (teks: string) => new TextEncoder().encode(teks).length

const PESAN: Record<string, string> = {
  bahan_kurang:
    'Bahan kurang: tulis catatan isi episode minimal 30 huruf, atau tempel transkripnya.',
  kuota_habis:
    'Kuota (bersama Tanya) sudah habis. Kuota harian terisi lagi besok, kuota bulanan bulan depan.',
  batas_biaya: 'Batas biaya AI bulan ini sudah tercapai, jadi draf belum bisa dibuat.',
  ai_tidak_tersedia: 'Layanan AI sedang tidak tersedia. Coba lagi nanti.',
  draf_gagal: 'Draf tidak berhasil dibuat. Draf sebelumnya, bila ada, tidak berubah.',
  batas_waktu:
    'Terlalu lama menunggu. Draf mungkin tetap dibuat; periksa hasil di bawah sebelum membuat lagi.',
}
const pesanDraf = (e: unknown) => (e instanceof GalatApi && PESAN[e.kode]) || pesanGalat(e)

/** Baris kosong dibuang; urutan kunci dibuat tetap supaya bisa dibandingkan. */
const baris = (daftar: string[]) => daftar.map((t) => t.trim()).filter(Boolean)
const bersihKerangka = (k: IsiKerangka): IsiKerangka => ({
  pembuka: k.pembuka,
  bagian: k.bagian.map((b) => ({ judul: b.judul, poin: baris(b.poin) })),
  penutup: k.penutup,
  daftar: baris(k.daftar),
})
const bersihPaket = (p: IsiPaket): IsiPaket => ({
  judul: [...p.judul],
  deskripsi: p.deskripsi,
  catatan_episode: p.catatan_episode,
  caption: Object.fromEntries(PLATFORM.map((k) => [k, p.caption[k]])) as IsiPaket['caption'],
})

export interface Entri {
  keadaan: Bagian<KeadaanDraf>
  form: {
    ada_tamu: boolean
    topik: string
    tamu: string
    catatan: string
    transkrip: string
  }
  /** Salinan isi server yang boleh diubah pengguna. */
  kerangka: IsiKerangka | null
  paket: IsiPaket | null
  /** Penanda versi server yang menjadi asal salinan. */
  asal: Record<JenisDraf, string>
  /** Isi versi itu; salinan yang berbeda darinya berarti belum disimpan. */
  dasar: Record<JenisDraf, string>
  /** Server berubah sementara ada ubahan lokal; menunggu pilihan pengguna. */
  bentrok: Record<JenisDraf, boolean>
  galat: Record<JenisDraf, string>
}

const baru = (): Entri => ({
  keadaan: awal(),
  form: { ada_tamu: true, topik: '', tamu: '', catatan: '', transkrip: '' },
  kerangka: null,
  paket: null,
  asal: { kerangka: '', paket: '' },
  dasar: { kerangka: '', paket: '' },
  bentrok: { kerangka: false, paket: false },
  galat: { kerangka: '', paket: '' },
})

/** Bentuk yang bisa dibandingkan; '' bila tidak ada. */
const rupa = (jenis: JenisDraf, isi: IsiKerangka | IsiPaket | null | undefined): string => {
  if (!isi) return ''
  return JSON.stringify(
    jenis === 'kerangka' ? bersihKerangka(isi as IsiKerangka) : bersihPaket(isi as IsiPaket),
  )
}

export function berubah(entri: Entri, jenis: JenisDraf): boolean {
  return entri[jenis] !== null && rupa(jenis, entri[jenis]) !== entri.dasar[jenis]
}

const versi = (draf: KeadaanDraf[JenisDraf]) =>
  draf ? JSON.stringify([draf.dibuat_pada, draf.isi]) : ''

/** Ganti salinan lokal dengan isi server. */
function pakaiServer(entri: Entri, jenis: JenisDraf): void {
  const data = entri.keadaan.isi?.data
  if (!data) return
  entri.asal[jenis] = versi(data[jenis])
  entri.dasar[jenis] = rupa(jenis, data[jenis]?.isi)
  entri.bentrok[jenis] = false
  if (jenis === 'kerangka') {
    const k = data.kerangka
    entri.kerangka = k ? bersihKerangka(k.isi) : null
    if (k && !entri.form.topik) {
      entri.form.ada_tamu = k.bahan.ada_tamu
      entri.form.topik = k.bahan.topik
      entri.form.tamu = k.bahan.tamu ?? ''
    }
  } else {
    const p = data.paket
    entri.paket = p ? bersihPaket(p.isi) : null
    if (p && !entri.form.catatan) entri.form.catatan = p.bahan.catatan ?? ''
  }
}

/** Sesudah muat ulang: ubahan lokal tidak ditimpa diam-diam. */
function sinkron(entri: Entri, jenis: JenisDraf): void {
  const data = entri.keadaan.isi?.data
  if (!data) return
  if (versi(data[jenis]) === entri.asal[jenis]) {
    entri.bentrok[jenis] = false
  } else if (berubah(entri, jenis) && rupa(jenis, entri[jenis]) !== rupa(jenis, data[jenis]?.isi)) {
    entri.bentrok[jenis] = true
  } else {
    pakaiServer(entri, jenis)
  }
}

/** Pertahankan ubahan lokal; Simpan berikutnya menimpa versi server. */
function pakaiLokal(entri: Entri, jenis: JenisDraf): void {
  const data = entri.keadaan.isi?.data
  if (!data) return
  entri.asal[jenis] = versi(data[jenis])
  entri.dasar[jenis] = rupa(jenis, data[jenis]?.isi)
  entri.bentrok[jenis] = false
}

/**
 * Draf disimpan per episode selama akun sama, jadi ubahan dan transkrip tidak hilang
 * saat panel ditutup, pindah halaman, atau sesi habis. Transkrip hanya ada di memori.
 */
export const useDrafStore = defineStore('draf', () => {
  const daftar = ref<Record<string, Entri>>({})
  const pemuatan = new Map<string, ReturnType<typeof pemuat<KeadaanDraf>>>()
  /** Satu pembuatan sekaligus: kuotanya bersama. */
  const membuat = ref<{ id: string; jenis: JenisDraf } | null>(null)
  const menyimpan = ref<{ id: string; jenis: JenisDraf } | null>(null)
  // Naik tiap ganti akun; hasil permintaan akun lama dibuang.
  let sesi = 0
  /** Akun pemilik isi di memori. */
  let pemilik: string | null = null

  const belumDisimpan = computed(
    () =>
      membuat.value !== null ||
      Object.values(daftar.value).some(
        (e) => e.form.transkrip !== '' || berubah(e, 'kerangka') || berubah(e, 'paket'),
      ),
  )

  async function muat(id: string): Promise<void> {
    if (!daftar.value[id]) {
      daftar.value[id] = baru()
      pemuatan.set(id, pemuat<KeadaanDraf>(toRef(daftar.value[id], 'keadaan'), true))
    }
    const entri = daftar.value[id]
    await pemuatan.get(id)?.muat(() => api.draf(id))
    sinkron(entri, 'kerangka')
    sinkron(entri, 'paket')
  }

  /** Hanya jenis yang diminta diambil dari jawaban, agar jawaban lain tidak menimpanya. */
  async function terapkan(
    id: string,
    jenis: JenisDraf,
    hasil: Awaited<ReturnType<typeof api.draf>>,
  ): Promise<void> {
    const entri = daftar.value[id]
    if (!entri) return
    const lama = entri.keadaan.isi?.data ?? hasil.data
    const { kuota, tersedia, batas } = hasil.data
    const data = { ...lama, kuota, tersedia, batas, [jenis]: hasil.data[jenis] }
    await pemuatan.get(id)?.muat(() => Promise.resolve({ data, meta: hasil.meta }))
    pakaiServer(entri, jenis)
  }

  /** Sisa kuota dan draf bisa berubah walau gagal; isi di layar tidak boleh hilang. */
  async function segarkan(id: string, jenis: JenisDraf, ini: number): Promise<void> {
    const hasil = await api.draf(id).catch(() => null)
    const entri = daftar.value[id]
    if (ini !== sesi || !hasil || !entri?.keadaan.isi) return
    entri.keadaan.isi = hasil
    sinkron(entri, jenis)
  }

  async function buat(id: string, jenis: JenisDraf): Promise<void> {
    const entri = daftar.value[id]
    if (!entri || membuat.value || menyimpan.value?.id === id) return
    const { ada_tamu, topik, tamu, catatan, transkrip } = entri.form
    if (jenis === 'paket' && byte(transkrip) > MAKS_TRANSKRIP_BYTE) return
    const bahan: BahanKerangka | BahanPaket =
      jenis === 'kerangka'
        ? { ada_tamu, topik, tamu: ada_tamu ? tamu.trim() || null : null }
        : { catatan: catatan.trim() || null, transkrip: transkrip.trim() || null }

    const ini = sesi
    membuat.value = { id, jenis }
    entri.galat[jenis] = ''
    try {
      const hasil = await api.buatDraf(id, jenis, bahan)
      if (ini === sesi) await terapkan(id, jenis, hasil)
    } catch (e) {
      if (ini !== sesi) return
      entri.galat[jenis] = pesanDraf(e)
      await segarkan(id, jenis, ini)
    } finally {
      if (ini === sesi) membuat.value = null
    }
  }

  async function simpan(id: string, jenis: JenisDraf): Promise<void> {
    const entri = daftar.value[id]
    if (!entri || menyimpan.value) return
    if (membuat.value?.id === id || entri.bentrok[jenis]) return
    const isi =
      jenis === 'kerangka'
        ? entri.kerangka && bersihKerangka(entri.kerangka)
        : entri.paket && bersihPaket(entri.paket)
    if (!isi) return

    const ini = sesi
    menyimpan.value = { id, jenis }
    entri.galat[jenis] = ''
    try {
      const hasil = await api.simpanDraf(id, jenis, isi)
      if (ini === sesi) await terapkan(id, jenis, hasil)
    } catch (e) {
      if (ini === sesi) entri.galat[jenis] = pesanGalat(e)
    } finally {
      if (ini === sesi) menyimpan.value = null
    }
  }

  /** Episode dihapus: draf dan transkripnya ikut dibuang. */
  function buang(id: string): void {
    delete daftar.value[id]
    pemuatan.delete(id)
  }

  /** Keluar, hapus akun, atau akun lain masuk. */
  function kosongkan(): void {
    sesi++
    pemilik = null
    daftar.value = {}
    pemuatan.clear()
    membuat.value = null
    menyimpan.value = null
  }

  /** Sesi habis tidak mengosongkan apa pun; akun yang sama mendapat isinya kembali. */
  function masukSebagai(id: string): void {
    if (pemilik !== null && pemilik !== id) kosongkan()
    pemilik = id
    for (const e of Object.values(daftar.value)) e.galat = { kerangka: '', paket: '' }
  }

  return {
    daftar,
    membuat,
    menyimpan,
    belumDisimpan,
    muat,
    buat,
    simpan,
    pakaiServer: (id: string, jenis: JenisDraf) => {
      const entri = daftar.value[id]
      if (entri) pakaiServer(entri, jenis)
    },
    pakaiLokal: (id: string, jenis: JenisDraf) => {
      const entri = daftar.value[id]
      if (entri) pakaiLokal(entri, jenis)
    },
    buang,
    kosongkan,
    masukSebagai,
  }
})
