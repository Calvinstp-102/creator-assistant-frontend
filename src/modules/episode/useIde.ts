// Tampilan wajib memasang ref="isianJudul" untuk perpindahan fokus.
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat } from '../../global/api'
import { modulAktif } from '../../global/app'
import { waktuZona } from '../../global/format'
import { useAkunStore } from '../akun/stores/akun'
import { useChatStore } from '../tanya/stores/chat'
import { type Ide } from './api'
import { useIdeStore } from './stores/ide'

/** Batas panjang pertanyaan menurut kontrak. */
const MAKS_PERTANYAAN = 1000

export function useIde() {
  const data = useIdeStore()
  const akun = useAkunStore()
  const chat = useChatStore()
  const router = useRouter()
  const adaTanya = modulAktif('tanya')

  const form = ref({ judul: '', catatan: '' })
  /** null berarti form dipakai untuk menambah. */
  const diubah = ref<string | null>(null)
  const akanDihapus = ref<Ide>()
  /** Ide yang sedang akan dijadikan episode. */
  const dijadikan = ref<Ide>()
  const jadwal = ref('')
  const mengirim = ref(false)
  const galat = ref('')
  const berhasilJadi = ref(false)

  const isianJudul = useTemplateRef<HTMLInputElement>('isianJudul')

  const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu, false)

  const items = computed(() => data.daftar.isi?.data.items ?? [])
  const semua = computed(() => (data.jumlah ? data.jumlah.aktif + data.jumlah.arsip : null))
  function batal() {
    diubah.value = null
    form.value = { judul: '', catatan: '' }
  }

  function ubah(ide: Ide) {
    diubah.value = ide.id
    form.value = { judul: ide.judul, catatan: ide.catatan ?? '' }
    isianJudul.value?.focus()
  }

  /** true bila berhasil. Permintaan kedua selagi menunggu diabaikan. */
  async function jalankan(aksi: () => Promise<void>): Promise<boolean> {
    if (mengirim.value) return false
    mengirim.value = true
    galat.value = ''
    berhasilJadi.value = false
    const berhasil = await aksi().then(
      () => true,
      (e: unknown) => {
        galat.value = pesanGalat(e)
        return false
      },
    )
    mengirim.value = false
    return berhasil
  }

  async function simpan() {
    const isi = { judul: form.value.judul, catatan: form.value.catatan || null }
    const id = diubah.value
    if (!(await jalankan(() => (id === null ? data.buat(isi) : data.ubah(id, isi))))) return
    batal()
  }

  function mintaHapus(ide: Ide) {
    galat.value = ''
    akanDihapus.value = ide
  }

  async function hapus() {
    const id = akanDihapus.value?.id
    if (id === undefined || !(await jalankan(() => data.hapus(id)))) return
    akanDihapus.value = undefined
    if (diubah.value === id) batal()
  }

  function mulaiJadikan(ide: Ide) {
    galat.value = ''
    jadwal.value = ''
    dijadikan.value = ide
  }

  async function jadikan() {
    const id = dijadikan.value?.id
    if (id === undefined) return
    if (!(await jalankan(() => data.jadikanEpisode(id, jadwal.value || null)))) return
    dijadikan.value = undefined
    berhasilJadi.value = true
  }

  function bahas(ide: Ide) {
    const catatan = ide.catatan ? ` Catatan: ${ide.catatan}` : ''
    chat.titipkan(
      `Bantu saya mengembangkan ide video "${ide.judul}".${catatan}`.slice(0, MAKS_PERTANYAAN),
    )
    void router.push('/chat')
  }

  onMounted(() => data.pilihStatus('aktif'))

  return {
    data,
    adaTanya,
    form,
    diubah,
    akanDihapus,
    dijadikan,
    jadwal,
    mengirim,
    galat,
    berhasilJadi,
    waktu,
    items,
    semua,
    batal,
    ubah,
    jalankan,
    simpan,
    mintaHapus,
    hapus,
    mulaiJadikan,
    jadikan,
    bahas,
  }
}
