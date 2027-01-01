// Tampilan wajib memasang ref="papan" (punya fokus()) dan ref="judulEpisode" untuk perpindahan fokus.
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat, type KalenderItem } from '../../global/api'
import { modulAktif } from '../../global/app'
import { tanggalData } from '../../global/format'
import { agenda, gabung, hariIniDi, seninDari } from '../../global/jadwal'
import { useAkunStore } from '../akun/stores/akun'
import { useKalenderStore } from './stores/kalender'

type Dialog =
  | { jenis: 'baru'; tanggal: string }
  | { jenis: 'ubah'; item: KalenderItem; beriTanggal: boolean }
  | { jenis: 'hapus'; item: KalenderItem }

export function useKalender() {
  const data = useKalenderStore()
  const akun = useAkunStore()
  const papan = useTemplateRef<{ fokus: () => void }>('papan')
  const judulEpisode = useTemplateRef<HTMLElement>('judulEpisode')
  const router = useRouter()

  const dialog = ref<Dialog>()
  const mengirim = ref(false)
  /** Pesan ditampilkan di dekat tombol yang ditekan: dialog hapus, atau baris episode (ID-nya). */
  const galat = ref<{ di: string; pesan: string }>()

  const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))

  /** Daftar diurutkan dengan yang tanpa jadwal di atas, jadi semuanya ada di halaman pertama. */
  const belumBerjadwal = computed(() => {
    const tampil = data.daftar.isi?.data
    const isi = tampil?.halaman === 1 ? tampil : data.pertama.isi?.data
    if (!isi) return []
    return isi.items.filter((i) => !i.jadwal_pada && !i.terbit_pada && i.status !== 'batal')
  })

  /** Yang tampil di "Potongan lepas" tidak diulang di daftar; halaman dan total tetap dari server. */
  const berjadwal = computed(() => {
    const lepas = new Set(belumBerjadwal.value.map((i) => i.id))
    return (data.daftar.isi?.data.items ?? []).filter((i) => !lepas.has(i.id))
  })

  /** Yang lewat tenggat hanya ditambahkan pada minggu yang memuat hari ini. */
  const itemPapan = computed(() => {
    const items = data.papan.isi?.data.items ?? []
    return data.awalPapan === seninDari(hariIni.value)
      ? gabung(items, data.tunggakan.isi?.data.items ?? [])
      : items
  })
  const acara = computed(() => agenda(itemPapan.value, hariIni.value))
  const momen = computed(() => data.papan.isi?.data.momen ?? [])

  const halamanEpisode = (item: KalenderItem) => `/episode/${item.id}`
  // Tanpa modul Episode tidak ada halaman episode: item dibuka di dialog ubah.
  const adaEpisode = modulAktif('episode')
  const detail = (item: KalenderItem) =>
    adaEpisode ? router.push(halamanEpisode(item)) : ubah(item)

  function tambah(tanggal: string) {
    dialog.value = { jenis: 'baru', tanggal }
  }
  function ubah(item: KalenderItem, beriTanggal = false) {
    dialog.value = { jenis: 'ubah', item, beriTanggal }
  }
  function mintaHapus(item: KalenderItem) {
    galat.value = undefined
    dialog.value = { jenis: 'hapus', item }
  }
  function tutupDialog() {
    dialog.value = undefined
  }

  async function pindah(senin: string, keMinggu = false) {
    const selesai = data.bukaPapan(senin)
    if (keMinggu) {
      await nextTick()
      papan.value?.fokus()
    }
    await selesai
  }

  /** true bila berhasil. */
  async function jalankan(di: string, aksi: () => Promise<void>): Promise<boolean> {
    mengirim.value = true
    galat.value = undefined
    const berhasil = await aksi().then(
      () => true,
      (e: unknown) => {
        galat.value = { di, pesan: pesanGalat(e) }
        return false
      },
    )
    mengirim.value = false
    return berhasil
  }

  async function hapus(id: string) {
    if (!(await jalankan('hapus', () => data.hapus(id)))) return
    tutupDialog()
    // Tombol pembuka dialog ikut hilang bersama itemnya.
    await nextTick()
    judulEpisode.value?.focus()
  }

  function keterangan(item: KalenderItem): string {
    if (item.terbit_pada) return `Terbit ${tanggalData(item.terbit_pada)}`
    if (!item.jadwal_pada) return 'Belum ada tanggal'
    const awalan = item.status === 'batal' ? 'Dulu dijadwalkan' : 'Dijadwalkan'
    return `${awalan} ${tanggalData(item.jadwal_pada)}`
  }

  onMounted(async () => {
    const fokus = data.fokusJadwal
    data.fokusJadwal = false
    void data.buka(hariIni.value)
    if (!fokus) return
    await nextTick()
    papan.value?.fokus()
  })

  return {
    data,
    dialog,
    mengirim,
    galat,
    hariIni,
    belumBerjadwal,
    berjadwal,
    acara,
    momen,
    halamanEpisode,
    adaEpisode,
    detail,
    tambah,
    ubah,
    mintaHapus,
    tutupDialog,
    pindah,
    jalankan,
    hapus,
    keterangan,
  }
}
