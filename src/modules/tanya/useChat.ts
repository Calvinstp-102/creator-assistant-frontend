import { computed, nextTick, onMounted, ref } from 'vue'
import { angka, NAMA_STATUS, tanggalData } from '../../global/format'
import { useAkunStore } from '../akun/stores/akun'
import { useChatStore, type GalatChat } from './stores/chat'

export const MAKS = 1000
const GALAT: Record<string, { judul: string; isi?: string }> = {
  kuota_habis: {
    judul: 'Kuota pesan sudah habis',
    isi: 'Kuota harian terisi lagi besok, kuota bulanan bulan depan.',
  },
  batas_biaya: {
    judul: 'Batas biaya AI tercapai',
    isi: 'Fitur AI berhenti sementara. Jadwal dan catatan tetap bisa dipakai.',
  },
  ai_tidak_tersedia: { judul: 'Layanan AI sedang mati', isi: 'Coba beberapa saat lagi.' },
  tanpa_kanal: {
    judul: 'Tanya butuh kanal',
    isi: 'Sambungkan kanal dulu supaya pertanyaan soal angka bisa dijawab.',
  },
  batas_waktu: {
    judul: 'Jawaban terlalu lama',
    isi: 'Pertanyaan mungkin tetap tersimpan; periksa pesan di atas sebelum mengirim lagi.',
  },
}
/** Menurut kontrak, pada galat ini pertanyaan tidak disimpan. */
const TIDAK_TERSIMPAN = ['kuota_habis', 'batas_biaya', 'ai_tidak_tersedia']

// Tabel bukti membawa nama kolom basis data; di layar dipakai istilah yang sama dengan dasbor.
const NAMA_KOLOM: Record<string, string> = {
  views: 'Penayangan',
  menit_ditonton: 'Waktu tonton (menit)',
  sub_masuk: 'Subscriber didapat',
  sub_keluar: 'Subscriber hilang',
  total_subscriber: 'Total subscriber',
}
export const namaKolom = (kunci: string) => NAMA_KOLOM[kunci] ?? kunci
const TANGGAL = /\d{4}-\d{2}-\d{2}/g
export const tanggalDiTeks = (teks: string) => teks.replace(TANGGAL, (t) => tanggalData(t, 'short'))

export function useChat() {
  const data = useChatStore()
  const akun = useAkunStore()
  const akanDihapus = ref<{ id: string; judul: string }>()
  /** Di HP hanya percakapan yang dibuka yang tampil, kecuali diminta semua. */
  const semua = ref(false)

  const teks = computed({
    get: () => (data.dipilih === null ? data.titipan : (data.draf[data.dipilih] ?? '')),
    set: (nilai: string) => {
      if (data.dipilih === null) data.titipan = nilai
      else data.draf[data.dipilih] = nilai
    },
  })
  const kuota = computed(() => data.kuota.isi?.data)
  const memproses = computed(() => data.mengirim !== null && data.mengirim === data.dipilih)
  const tertutup = computed(() => kuota.value?.tersedia === false)
  const bolehKirim = computed(
    () => data.mengirim === null && !tertutup.value && teks.value.trim() !== '',
  )
  const galatKirim = computed(() =>
    data.dipilih === null ? undefined : data.galatKirim[data.dipilih],
  )
  const galat = computed(() => data.galatAksi ?? galatKirim.value)

  /** Alasan kirim terkunci, sejauh bisa dibaca dari kuota. */
  const terkunci = computed(() => {
    const k = kuota.value
    if (!k || k.tersedia) return
    if (k.bulanan.terpakai >= k.bulanan.batas) {
      return {
        judul: 'Pesan bulan ini sudah habis',
        isi: `${angka(k.bulanan.terpakai)} dari ${angka(k.bulanan.batas)} terpakai. Bisa bertanya lagi bulan depan.`,
      }
    }
    if (k.harian.terpakai >= k.harian.batas) {
      return {
        judul: 'Pesan hari ini sudah habis',
        isi: `${angka(k.harian.terpakai)} dari ${angka(k.harian.batas)} terpakai. Bisa bertanya lagi besok.`,
      }
    }
    return {
      judul: 'Tanya belum bisa dipakai',
      isi: 'Layanan AI belum siap atau batas biaya AI sudah tercapai.',
    }
  })

  const sisa = (h: { terpakai: number; batas: number }) => angka(Math.max(0, h.batas - h.terpakai))
  const judul = (nilai: string | null) => nilai ?? 'Percakapan baru'
  const judulKini = computed(() => {
    const item = data.daftar.isi?.data.items.find((p) => p.id === data.dipilih)
    return data.dipilih === null ? 'Tanya' : judul(item?.judul ?? null)
  })
  const zona = computed(() => akun.pengguna?.zona_waktu ?? 'Asia/Jakarta')
  const format = (waktu: Date, opsi: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('id-ID', { ...opsi, timeZone: zona.value }).format(waktu)
  const jam = (iso: string) => format(new Date(iso), { hour: '2-digit', minute: '2-digit' })

  /** "Hari ini, 13.20", "Selasa, 29 Des", atau "20 Des" (dengan tahun bila bukan tahun ini). */
  function kapan(iso: string): string {
    const waktu = new Date(iso)
    const kini = new Date()
    const hari: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
    const penuh = { ...hari, year: 'numeric' } as const
    if (format(waktu, penuh) === format(kini, penuh)) return `Hari ini, ${jam(iso)}`
    if (kini.getTime() - waktu.getTime() < 6 * 864e5) {
      return format(waktu, { ...hari, weekday: 'long' })
    }
    const tahun = { year: 'numeric' } as const
    return format(waktu, format(waktu, tahun) === format(kini, tahun) ? hari : penuh)
  }

  /** Tabel dari semua jawaban, dinomori agar bisa dirujuk dari pesannya. */
  const bukti = computed(() =>
    (data.dipilih === null ? [] : (data.pesan.isi?.data.items ?? []))
      .flatMap((p) => (p.data_mentah ?? []).map((tabel) => ({ pesan: p.id, tabel })))
      .map((b, i) => ({ ...b, nomor: i + 1 })),
  )

  // Selain "Jadwal konten" (buatan pengguna), tabel bukti berasal dari YouTube.
  const buktiYoutube = computed(() => bukti.value.some((b) => b.tabel.judul !== 'Jadwal konten'))
  // Pesan baku (ditolak) bukan tulisan AI. data_mentah hanya terisi pada jawaban yang ditolak,
  // jadi penanda YouTube di kolom obrolan tidak bisa bergantung pada tabel.
  const adaJawaban = computed(
    () =>
      data.dipilih !== null &&
      !!data.pesan.isi?.data.items.some((p) => p.peran === 'asisten' && !p.ditolak),
  )

  async function lihat(nomor: number) {
    await nextTick()
    const wadah = document.getElementById(`tabel-${nomor}`)
    wadah?.focus({ preventScroll: true })
    wadah?.scrollIntoView?.({ block: 'center' })
  }

  function sel(nilai: string | number | null, kolom: string | undefined): string {
    if (typeof nilai !== 'string') return angka(nilai)
    if (kolom === 'Metrik') return namaKolom(nilai)
    if (kolom === 'Status') return (NAMA_STATUS as Record<string, string>)[nilai] ?? nilai
    return kolom === 'Terbit' || kolom === 'Jadwal' ? tanggalDiTeks(nilai) : nilai
  }

  const judulGalat = (g: GalatChat) =>
    GALAT[g.kode]?.judul ?? (data.galatAksi ? 'Tidak berhasil' : 'Jawaban gagal dibuat')
  function uraian(g: GalatChat): string {
    const isi = GALAT[g.kode]?.isi ?? g.pesan
    return TIDAK_TERSIMPAN.includes(g.kode) ? `${isi} Pertanyaan belum terkirim.` : isi
  }

  function kirim() {
    if (!bolehKirim.value) return
    void (data.dipilih === null ? data.kirimTitipan() : data.kirim())
  }

  function buka(id: string) {
    semua.value = false
    void data.pilih(id)
  }

  async function hapus() {
    const target = akanDihapus.value
    if (target && (await data.hapus(target.id))) akanDihapus.value = undefined
  }

  function mintaHapus(id: string, nama: string) {
    data.galatAksi = null
    akanDihapus.value = { id, judul: nama }
  }

  onMounted(data.segarkan)

  return {
    data,
    akanDihapus,
    semua,
    teks,
    kuota,
    memproses,
    bolehKirim,
    galatKirim,
    galat,
    terkunci,
    sisa,
    judul,
    judulKini,
    kapan,
    bukti,
    buktiYoutube,
    adaJawaban,
    lihat,
    sel,
    judulGalat,
    uraian,
    kirim,
    buka,
    hapus,
    mintaHapus,
  }
}
