// Tenggat, daftar periksa, pita, dan target. Pemanggil yang menentukan kapan muatPekerjaan() dijalankan.
import { computed, onUnmounted, ref, watch } from 'vue'
import { type NamaTahap } from '../../global/api'
import { modulAktif } from '../../global/app'
import { tanggalLengkap } from '../../global/format'
import {
  gabung,
  hariIniDi,
  strip,
  tambahHari,
  type SelTahap,
  type Strip,
} from '../../global/jadwal'
import { awal, pemuat, type Bagian } from '../../global/pemuat'
import { useAkunStore } from '../akun/stores/akun'
import { api as apiEpisode, type KeadaanDraf } from '../episode/api'
import { useEpisodeStore } from '../episode/stores/episode'
import { api as apiRencana, ambilRentang, type BulanKalender, type Tunggakan } from '../rencana/api'

/** Pita: dua hari ke belakang, dua belas ke depan. */
const HARI_KERJA = 15

interface Tugas {
  s: Strip
  t: SelTahap
}

const BENDA: Record<string, string> = {
  riset: 'riset',
  rekam: 'rekaman',
  edit: 'editan',
  unggah: 'unggahan',
  klip: 'klip',
  bagikan: 'pembagian',
  terbit: 'jadwal terbit',
}

export function usePekerjaan() {
  const akun = useAkunStore()
  const episode = useEpisodeStore()
  // Bagian milik modul lain hanya tampil, dan API-nya hanya dipanggil, bila modulnya aktif.
  const adaRencana = modulAktif('rencana')
  const adaEpisode = modulAktif('episode')

  const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))
  const awalKerja = computed(() => tambahHari(hariIni.value, -2))

  const jadwal = ref<Bagian<BulanKalender>>(awal())
  const isiJadwal = pemuat<BulanKalender>(jadwal, true)
  const muatJadwal = () => isiJadwal.muat(() => ambilRentang(awalKerja.value, HARI_KERJA))
  const tunggakan = ref<Bagian<Tunggakan>>(awal())
  const isiTunggakan = pemuat<Tunggakan>(tunggakan, true)
  const muatTunggakan = () => isiTunggakan.muat(() => apiRencana.tertunggak())

  const siap = computed(() => jadwal.value.isi !== null && !tunggakan.value.memuat)
  const strips = computed(() =>
    gabung(jadwal.value.isi?.data.items ?? [], tunggakan.value.isi?.data.items ?? [])
      .filter((i) => i.status !== 'batal')
      .map((i) => strip(i, hariIni.value)),
  )

  /** Semua yang belum selesai, urut tanggal: yang paling lama lewat di depan. */
  const tugas = computed<Tugas[]>(() =>
    strips.value
      .flatMap((s) =>
        s.sel
          .filter(
            (t) =>
              t.keadaan !== 'ok' && !(t.kunci === 'terbit' && (s.usai || s.item.status === 'ide')),
          )
          .map((t) => ({ s, t })),
      )
      .sort((a, b) => a.t.tanggal.localeCompare(b.t.tanggal)),
  )
  const telat = computed(() => tugas.value.filter((x) => x.t.keadaan === 'telat'))
  const kini = computed(() => tugas.value.filter((x) => x.t.keadaan === 'kini'))
  const utama = computed(() => telat.value[0] ?? kini.value[0])
  const berikut = computed(() => tugas.value.find((x) => x !== utama.value))

  const namaDepan = computed(() => akun.pengguna?.nama.split(' ')[0] ?? '')

  const kalimat = computed(() => {
    const u = utama.value
    if (u) {
      const lewat = u.t.keadaan === 'telat'
      return {
        awalan: `${BENDA[u.t.kunci]} “${u.s.item.judul}”`,
        sorot: lewat ? 'ketinggalan.' : 'jatuh hari ini.',
        nada: lewat ? 'coral' : 'lime',
      }
    }
    if (!strips.value.length) return { awalan: 'belum ada', sorot: 'episode.', nada: 'lime' }
    // Tanpa daftar tunggakan, "aman" tidak bisa dipastikan.
    if (tunggakan.value.galat) return { awalan: 'ini', sorot: 'jadwalmu.', nada: 'lime' }
    return { awalan: 'semuanya', sorot: 'aman.', nada: 'lime' }
  })

  const tanggalHari = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    })

  const judulHari = computed(() => tanggalLengkap(hariIni.value))

  // Daftar periksa tahap yang disorot.
  const tahapUtama = computed(() =>
    utama.value && utama.value.t.kunci !== 'terbit'
      ? (utama.value.t.kunci as NamaTahap)
      : undefined,
  )
  const idUtama = computed(() => (tahapUtama.value ? utama.value!.s.item.id : undefined))
  const detail = computed(() =>
    episode.item?.id === idUtama.value
      ? episode.tahap.isi?.data.items.find((t) => t.tahap === tahapUtama.value)
      : undefined,
  )
  /** Butir yang dicentang di halaman ini tetap tampil, supaya bisa dibatalkan. */
  const baruDicentang = ref(new Set<number>())
  const butir = computed(() =>
    (detail.value?.daftar_periksa ?? [])
      .map((b, i) => ({ ...b, i }))
      .filter((b) => !b.selesai || baruDicentang.value.has(b.i)),
  )
  const sisaButir = computed(() => butir.value.filter((b) => !b.selesai).length)
  const sudahLain = computed(() => (detail.value?.daftar_periksa.length ?? 0) - butir.value.length)

  watch(
    () => [idUtama.value, tahapUtama.value],
    () => {
      baruDicentang.value = new Set()
      if (idUtama.value === undefined) episode.tutup()
      else void episode.buka(utama.value!.s.item)
    },
    { immediate: true },
  )

  async function ubahTahap(isi: Parameters<typeof apiEpisode.ubahTahap>[2]): Promise<boolean> {
    const id = idUtama.value
    const nama = tahapUtama.value
    if (id === undefined || !nama) return false
    return episode.jalankan(async () => {
      await apiEpisode.ubahTahap(id, nama, isi)
      await episode.muatTahap()
    })
  }

  function centang(urutan: number) {
    const daftar = detail.value?.daftar_periksa
    if (!daftar) return
    baruDicentang.value.add(urutan)
    void ubahTahap({
      daftar_periksa: daftar.map((b, i) => (i === urutan ? { ...b, selesai: !b.selesai } : b)),
    })
  }

  async function tandaiSelesai() {
    if (await ubahTahap({ selesai: true })) await Promise.all([muatJadwal(), muatTunggakan()])
  }

  // Tamu dan kerangka episode pada tugas berikutnya.
  const draf = ref<Bagian<KeadaanDraf>>(awal())
  const isiDraf = pemuat<KeadaanDraf>(draf)
  watch(
    () => berikut.value?.s.item.id,
    (id) => {
      isiDraf.kosongkan()
      if (adaEpisode && id !== undefined) void isiDraf.muat(() => apiEpisode.draf(id))
    },
    { immediate: true },
  )
  const kerangka = computed(() => draf.value.isi?.data.kerangka)

  const belumSiap = computed(() =>
    strips.value
      .filter(
        (s) =>
          s.item.status === 'dijadwalkan' &&
          !!s.item.jadwal_pada &&
          s.item.jadwal_pada >= hariIni.value &&
          !s.item.tahap.some((t) => t.tahap !== 'klip' && t.tahap !== 'bagikan'),
      )
      .sort((a, b) => a.item.jadwal_pada!.localeCompare(b.item.jadwal_pada!)),
  )

  const target = computed(() => jadwal.value.isi?.data.target)
  const jadwalBerikut = computed(() =>
    strips.value
      .map((s) => s.item)
      .filter(
        (i) => i.status === 'dijadwalkan' && !!i.jadwal_pada && i.jadwal_pada >= hariIni.value,
      )
      .sort((a, b) => a.jadwal_pada!.localeCompare(b.jadwal_pada!))
      .at(0),
  )

  const tujuan = (id: string, tab?: string) =>
    adaEpisode ? { path: `/episode/${id}`, query: tab ? { tab } : {} } : { path: '/kalender' }

  /** Tanpa modul Rencana tidak ada yang dipanggil. */
  const muatPekerjaan = () => Promise.all(adaRencana ? [muatJadwal(), muatTunggakan()] : [])

  onUnmounted(episode.tutup)

  return {
    adaRencana,
    adaEpisode,
    HARI_KERJA,
    episode,
    hariIni,
    awalKerja,
    jadwal,
    tunggakan,
    muatJadwal,
    muatTunggakan,
    muatPekerjaan,
    siap,
    strips,
    telat,
    kini,
    utama,
    berikut,
    namaDepan,
    kalimat,
    tanggalHari,
    judulHari,
    tahapUtama,
    idUtama,
    detail,
    butir,
    sisaButir,
    sudahLain,
    centang,
    tandaiSelesai,
    draf,
    kerangka,
    belumSiap,
    target,
    jadwalBerikut,
    tujuan,
  }
}
