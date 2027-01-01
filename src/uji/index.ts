import type { MenuSaya } from '../global/modulApi'

// Untuk data uji saja: uuid yang mudah dibaca, urutannya mengikuti angka.
export const u = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`

/** kode: [nama, wajib, butuh], sama dengan isi bawaan tabel modul. */
const MODUL = {
  akun: ['Akun', true, null],
  kanal: ['Kanal', true, null],
  dashboard: ['Dashboard', false, null],
  laporan: ['Laporan', false, null],
  tanya: ['Tanya', false, null],
  rencana: ['Jadwal', false, null],
  episode: ['Episode', false, 'rencana'],
} as const
export type KodeModul = keyof typeof MODUL
export type KodeOpsional = Exclude<KodeModul, 'akun' | 'kanal'>

type Butir = [nama: string, modul: string, alamat: string]
/** Menu bawaan. Kepala kelompok berisi sub menunya. */
export const MENU: { nama: string; ikon: string; isi: Butir | Butir[] }[] = [
  { nama: 'Beranda', ikon: 'hari', isi: ['Beranda', 'dashboard', '/'] },
  {
    nama: 'Kanal',
    ikon: 'kanal',
    isi: [
      ['Angka', 'dashboard', '/angka'],
      ['Laporan mingguan', 'laporan', '/kanal?tab=laporan'],
      ['Sambungan', 'kanal', '/kanal?tab=sambungan'],
    ],
  },
  {
    nama: 'Episode',
    ikon: 'ide',
    isi: [
      ['Daftar episode', 'episode', '/episode'],
      ['Ide tersimpan', 'episode', '/ide'],
    ],
  },
  {
    nama: 'Jadwal',
    ikon: 'jadwal',
    isi: [
      ['Kalender', 'rencana', '/kalender'],
      ['Rencana minggu depan', 'rencana', '/rencana'],
    ],
  },
  { nama: 'Tanya', ikon: 'tanya', isi: ['Tanya', 'tanya', '/chat'] },
]

const berkelompok = (isi: Butir | Butir[]): isi is Butir[] => Array.isArray(isi[0])

interface Pilihan {
  /** Dimatikan akun ini. */
  mati?: readonly KodeOpsional[]
  /** Dimatikan pengelola untuk semua akun. */
  matiSemua?: readonly KodeOpsional[]
  pengelola?: boolean
  /** Modul dan menu di luar bawaan. */
  modulLain?: { kode: string; nama: string }[]
  menuLain?: typeof MENU
}

/** Isi `data` GET /modul, disaring seperti di server. */
export function modulSaya({
  mati = [],
  matiSemua = [],
  pengelola = false,
  modulLain = [],
  menuLain = [],
}: Pilihan = {}) {
  const sakelar = (kode: string) => ({
    aktif_semua: !matiSemua.includes(kode as KodeOpsional),
    aktif_saya: !mati.includes(kode as KodeOpsional),
  })
  const hidup = (kode: string) => sakelar(kode).aktif_semua && sakelar(kode).aktif_saya
  const modul = [
    ...Object.entries(MODUL).map(([kode, [nama, wajib, butuh]], i) => ({
      id: u(900 + i),
      kode,
      nama,
      wajib,
      butuh,
      ...sakelar(kode),
      nyala: hidup(kode) && (butuh === null || hidup(butuh)),
    })),
    ...modulLain.map((m, i) => ({
      ...m,
      id: u(920 + i),
      wajib: false,
      butuh: null,
      ...sakelar(m.kode),
      nyala: true,
    })),
  ]
  const nyala = new Set<string>(modul.filter((m) => m.nyala).map((m) => m.kode))
  const baris = ([nama, kode, alamat]: Butir, id: number, ikon: string | null = null) => ({
    id: u(id),
    nama,
    alamat,
    ikon,
    modul: kode,
  })
  const menu = [...MENU, ...menuLain].flatMap(({ nama, ikon, isi }, i): MenuSaya[] => {
    const id = 1000 + i * 10
    if (!berkelompok(isi)) return nyala.has(isi[1]) ? [{ ...baris(isi, id, ikon), anak: [] }] : []
    const anak = isi.map((b, j) => baris(b, id + j + 1)).filter((b) => nyala.has(b.modul))
    return anak.length ? [{ id: u(id), nama, alamat: null, ikon, modul: null, anak }] : []
  })
  return { pengelola, modul, menu }
}
