// Modul dan menu untuk semua akun. Tiap ubahan langsung dikirim; jawaban server jadi isi layar.
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat, type Sukses } from '../../global/api'
import { adaHalaman, modulBerhalaman } from '../../global/menu'
import {
  api,
  type IsianMenu,
  type MenuKelola,
  type ModulKelola,
  type SubMenuKelola,
} from '../../global/modulApi'
import { awal, pemuat, type Bagian } from '../../global/pemuat'
import { useModulStore } from '../../global/stores/modul'

type Dialog =
  | { jenis: 'modul'; modul?: ModulKelola }
  | { jenis: 'menu'; menu?: MenuKelola | SubMenuKelola; induk: string | null; berisi: boolean }
  | { jenis: 'hapus-modul'; modul: ModulKelola }
  | { jenis: 'hapus-menu'; menu: MenuKelola | SubMenuKelola; anak: number }

export function useKelola() {
  const router = useRouter()
  const modulSaya = useModulStore()

  const modul = ref<Bagian<{ modul: ModulKelola[] }>>(awal())
  const menu = ref<Bagian<{ menu: MenuKelola[] }>>(awal())
  const pemuatModul = pemuat(modul, true)
  const pemuatMenu = pemuat(menu, true)
  const muatModul = () => pemuatModul.muat(api.kelolaModul)
  const muatMenu = () => pemuatMenu.muat(api.kelolaMenu)

  const daftarModul = computed(() => modul.value.isi?.data.modul ?? [])
  const daftarMenu = computed(() => menu.value.isi?.data.menu ?? [])
  const kepala = computed(() => daftarMenu.value.filter((m) => m.alamat === null))

  const dialog = ref<Dialog>()
  const mengirim = ref(false)
  const galat = ref('')
  const kabar = ref('')
  const galatMenuSaya = ref('')

  /** Menu di kepala halaman ikut berubah; gagalnya tidak membatalkan ubahan yang sudah tersimpan. */
  async function segarkanMenuSaya() {
    await modulSaya.muat()
    galatMenuSaya.value = modulSaya.galat
  }

  /** false bila gagal; pesannya di `galat`, dan dialog tetap terbuka. */
  async function jalankan<T>(
    bagian: { value: Bagian<T> },
    kirim: () => Promise<Sukses<T>>,
    pesan: string,
  ): Promise<boolean> {
    if (mengirim.value) return false
    mengirim.value = true
    galat.value = ''
    kabar.value = ''
    const berhasil = await kirim().then(
      (isi) => {
        bagian.value = { memuat: false, galat: '', isi }
        return true
      },
      (e: unknown) => {
        galat.value = pesanGalat(e)
        return false
      },
    )
    mengirim.value = false
    if (!berhasil) return false
    dialog.value = undefined
    kabar.value = pesan
    await segarkanMenuSaya()
    return true
  }

  function buka(isi: Dialog) {
    galat.value = ''
    dialog.value = isi
  }
  function tutup() {
    if (mengirim.value) return
    galat.value = ''
    dialog.value = undefined
  }

  const simpanModul = (isi: { kode: string; nama: string }, lama?: ModulKelola) =>
    jalankan(
      modul,
      () => (lama ? api.ubahModul(lama.id, { nama: isi.nama }) : api.tambahModul(isi)),
      lama ? 'Nama modul disimpan.' : `Modul ${isi.nama} ditambahkan.`,
    )
  async function hapusModul(m: ModulKelola) {
    // Menu modul itu ikut terhapus di server.
    if (await jalankan(modul, () => api.hapusModul(m.id), `Modul ${m.nama} dihapus.`))
      await muatMenu()
  }

  const simpanMenu = (isi: IsianMenu, id?: string) =>
    jalankan(
      menu,
      () => (id === undefined ? api.tambahMenu(isi) : api.ubahMenu(id, isi)),
      `Menu ${isi.nama} disimpan.`,
    )
  const hapusMenu = (m: SubMenuKelola) =>
    jalankan(menu, () => api.hapusMenu(m.id), `Menu ${m.nama} dihapus.`)

  /** Posisi sakelar mengikuti jawaban server, bukan kliknya. */
  function bacaSakelar(peristiwa: Event, kini: boolean): boolean {
    const kotak = peristiwa.target as HTMLInputElement
    const aktif = kotak.checked
    kotak.checked = kini
    return aktif
  }
  function aturModul(m: ModulKelola, peristiwa: Event) {
    const aktif = bacaSakelar(peristiwa, m.aktif)
    return jalankan(
      modul,
      () => api.ubahModul(m.id, { aktif }),
      `Modul ${m.nama} ${aktif ? 'dinyalakan' : 'dimatikan'} untuk semua akun.`,
    )
  }
  function aturMenu(m: SubMenuKelola, peristiwa: Event) {
    const aktif = bacaSakelar(peristiwa, m.aktif)
    return jalankan(
      menu,
      () => api.ubahMenu(m.id, { aktif }),
      `Menu ${m.nama} ${aktif ? 'ditampilkan' : 'disembunyikan'}.`,
    )
  }

  async function pindah(
    saudara: SubMenuKelola[],
    dari: number,
    langkah: -1 | 1,
    induk: string | null,
  ) {
    const m = saudara[dari]!
    const ke = dari + langkah
    if (ke < 0 || ke >= saudara.length) {
      kabar.value = `${m.nama} sudah paling ${langkah < 0 ? 'atas' : 'bawah'}.`
      return
    }
    const urutan = saudara.map((s) => s.id)
    urutan.splice(ke, 0, ...urutan.splice(dari, 1))
    await jalankan(
      menu,
      () => api.urutkanMenu(induk, urutan),
      `${m.nama} dipindah ke urutan ${ke + 1} dari ${saudara.length}.`,
    )
    // Memindah elemen melepas fokusnya.
    await nextTick()
    document
      .querySelector<HTMLElement>(
        `[data-menu="${m.id}"] [data-aksi="${langkah < 0 ? 'naik' : 'turun'}"]`,
      )
      ?.focus()
  }

  const tanpaHalaman = (m: ModulKelola) => !modulBerhalaman(router, m.kode)
  const menuTanpaHalaman = (m: SubMenuKelola) =>
    m.alamat !== null &&
    (!adaHalaman(router, m.alamat) || (m.modul !== null && !modulBerhalaman(router, m.modul)))
  const namaModul = (kode: string | null) =>
    daftarModul.value.find((m) => m.kode === kode)?.nama ?? kode ?? ''

  onMounted(() => Promise.all([muatModul(), muatMenu()]))

  return {
    modul,
    menu,
    muatModul,
    muatMenu,
    daftarModul,
    daftarMenu,
    kepala,
    dialog,
    mengirim,
    galat,
    kabar,
    galatMenuSaya,
    segarkanMenuSaya,
    buka,
    tutup,
    simpanModul,
    hapusModul,
    simpanMenu,
    hapusMenu,
    aturModul,
    aturMenu,
    pindah,
    tanpaHalaman,
    menuTanpaHalaman,
    namaModul,
  }
}
