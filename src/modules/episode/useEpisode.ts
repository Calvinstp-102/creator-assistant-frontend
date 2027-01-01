// Tampilan wajib memasang ref="judul" dan ref="kotakGalat" untuk fokus dan gulir.
import { computed, nextTick, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { GalatApi, pesanGalat, POLA_UUID } from '../../global/api'
import { angka, NAMA_STATUS, NAMA_TAHAP, tanggalLengkap } from '../../global/format'
import { hariIniDi, selisihHari, strip } from '../../global/jadwal'
import { useAkunStore } from '../akun/stores/akun'
import { api } from '../rencana/api'
import { useKalenderStore } from '../rencana/stores/kalender'
import { useDrafStore } from './stores/draf'
import { useEpisodeStore } from './stores/episode'

export const TAB = [
  ['persiapan', 'Persiapan'],
  ['kerangka', 'Kerangka'],
  ['paket', 'Paket terbit'],
  ['sesudah', 'Sesudah terbit'],
] as const
type Tab = (typeof TAB)[number][0]

export function useEpisode() {
  const rute = useRoute()
  const router = useRouter()
  const akun = useAkunStore()
  const data = useEpisodeStore()
  const kalender = useKalenderStore()
  const draf = useDrafStore()

  const keadaan = ref<'memuat' | 'ada' | 'tidak-ada' | 'gagal'>('memuat')
  const galatMuat = ref('')
  /** Tab bila alamat tidak menyebutnya; ditetapkan sekali saat episode dibuka. */
  const bawaan = ref<Tab>('persiapan')
  const judul = useTemplateRef<HTMLElement>('judul')
  // Naik tiap episode diminta; jawaban untuk episode lama dibuang.
  let urutan = 0

  async function muat(): Promise<void> {
    const ini = ++urutan
    const teks = String(rute.params.id)
    data.tutup()
    keadaan.value = 'memuat'
    // Dialog dan hasil hapus milik episode sebelumnya.
    dialog.value = undefined
    galatHapus.value = ''
    mengirim.value = false
    if (!POLA_UUID.test(teks)) {
      keadaan.value = 'tidak-ada'
      return
    }
    try {
      const { data: item } = await api.satuKalender(teks)
      if (ini !== urutan) return
      bawaan.value = item.status === 'terbit' ? 'sesudah' : 'persiapan'
      keadaan.value = 'ada'
      void data.buka(item)
      await nextTick()
      judul.value?.focus()
    } catch (e) {
      if (ini !== urutan) return
      if (e instanceof GalatApi && e.status === 404) {
        keadaan.value = 'tidak-ada'
        return
      }
      galatMuat.value = pesanGalat(e)
      keadaan.value = 'gagal'
    }
  }

  const dialog = ref<'ubah' | 'hapus'>()
  const mengirim = ref(false)
  const galatHapus = ref('')

  watch(() => rute.params.id, muat, { immediate: true })
  onUnmounted(() => {
    urutan++
    data.tutup()
  })

  const item = computed(() => (keadaan.value === 'ada' ? data.item : null))
  // Galat aksi tampil di atas tab; tombol pemicunya bisa jauh di bawah (HP).
  const kotakGalat = useTemplateRef<HTMLElement>('kotakGalat')
  watch(
    () => data.galat,
    async (pesan) => {
      if (!pesan) return
      await nextTick()
      kotakGalat.value?.scrollIntoView?.({ block: 'center' })
    },
  )
  watch(
    () => item.value?.id,
    (id) => {
      if (id !== undefined) void draf.muat(id)
    },
  )

  const tab = computed<Tab>(() => TAB.find(([k]) => k === rute.query.tab)?.[0] ?? bawaan.value)
  const keTab = (k: Tab) => ({ query: { tab: k } })

  const entri = computed(() => (item.value ? draf.daftar[item.value.id] : undefined))
  const server = computed(() => entri.value?.keadaan.isi?.data)
  const sisa = (h: { terpakai: number; batas: number }) => angka(Math.max(0, h.batas - h.terpakai))

  const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))

  /** Label keadaan: yang paling mendesak dulu. */
  const tanda = computed(() => {
    const i = item.value
    if (!i) return null
    if (i.status === 'terbit') return { nada: 'lime', ikon: '✓', teks: 'Terbit' }
    if (i.status === 'batal') return { nada: 'soft', ikon: '✕', teks: 'Batal' }
    const { sel } = strip({ ...i, tahap: data.tahap.isi?.data.items ?? [] }, hariIni.value)
    const tahapSaja = sel.filter((s) => s.kunci !== 'terbit')
    const nama = (kunci: string) => NAMA_TAHAP[kunci as keyof typeof NAMA_TAHAP]
    const telat = tahapSaja.find((s) => s.keadaan === 'telat')
    if (telat) {
      const lewat = selisihHari(telat.tanggal, hariIni.value)
      return { nada: 'coral', ikon: '▲', teks: `${nama(telat.kunci)} telat ${lewat} hari` }
    }
    const kini = tahapSaja.find((s) => s.keadaan === 'kini')
    if (kini) return { nada: 'lime', ikon: '●', teks: `${nama(kini.kunci)} jatuh tempo hari ini` }
    return { nada: 'soft', ikon: '○', teks: NAMA_STATUS[i.status] }
  })

  /** Tamu hanya dibaca dari bahan kerangka yang tersimpan. */
  const tamu = computed(() => {
    const bahan = server.value?.kerangka?.bahan
    if (!bahan) return ''
    if (!bahan.ada_tamu) return 'tanpa tamu'
    return bahan.tamu ? `tamu: ${bahan.tamu}` : 'ada tamu'
  })

  const keterangan = computed(() => {
    const i = item.value
    if (!i) return ''
    let kapan = 'Belum ada tanggal'
    if (i.terbit_pada) kapan = `Terbit ${tanggalLengkap(i.terbit_pada)}`
    else if (i.jadwal_pada) {
      const awalan = i.status === 'batal' ? 'Dulu dijadwalkan' : 'Dijadwalkan'
      kapan = `${awalan} ${tanggalLengkap(i.jadwal_pada)}`
    }
    return tamu.value ? `${kapan} · ${tamu.value}` : kapan
  })

  function tandaiTerbit() {
    const id = item.value?.id
    if (id !== undefined) void data.jalankan(() => kalender.ubah(id, { status: 'terbit' }))
  }

  async function hapus() {
    const id = item.value?.id
    if (id === undefined) return
    const ini = urutan
    mengirim.value = true
    galatHapus.value = ''
    try {
      await kalender.hapus(id)
      // Sudah pindah ke episode atau halaman lain: jangan ditarik.
      if (rute.params.id !== id) return
      kalender.fokusJadwal = true
      await router.replace('/kalender')
    } catch (e) {
      if (ini === urutan) galatHapus.value = pesanGalat(e)
    }
    if (ini === urutan) mengirim.value = false
  }

  return {
    data,
    draf,
    keadaan,
    galatMuat,
    muat,
    dialog,
    mengirim,
    galatHapus,
    item,
    tab,
    keTab,
    entri,
    server,
    sisa,
    hariIni,
    tanda,
    keterangan,
    tandaiTerbit,
    hapus,
  }
}
