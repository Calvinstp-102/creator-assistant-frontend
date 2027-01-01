import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat } from '../../global/api'
import { useDrafStore } from '../episode/stores/draf'
import { VERSI_KETENTUAN } from './ketentuan'
import { useAkunStore } from './stores/akun'

export function usePersetujuan() {
  const akun = useAkunStore()
  const draf = useDrafStore()
  const router = useRouter()
  const setuju = ref(false)
  const memuat = ref(true)
  const galatMuat = ref('')
  const galat = ref('')
  const mengirim = ref(false)

  // Status persetujuan diperiksa lagi: bisa sudah disetujui di perangkat lain.
  async function muat() {
    memuat.value = true
    galatMuat.value = ''
    await akun.segarkan().then(
      () => (akun.pengguna?.perlu_setuju === false ? router.replace('/') : undefined),
      (e: unknown) => (galatMuat.value = pesanGalat(e)),
    )
    memuat.value = false
  }

  async function kirim() {
    if (!setuju.value || !akun.pengguna) return
    mengirim.value = true
    galat.value = ''
    // Versi teks yang dibaca pengguna, bukan versi dari server.
    await akun.setujui(VERSI_KETENTUAN).then(
      () => router.replace('/'),
      (e: unknown) => (galat.value = pesanGalat(e)),
    )
    mengirim.value = false
  }

  // Pindah halaman sesudahnya diurus global/app.vue.
  async function keluar() {
    mengirim.value = true
    galat.value = ''
    await akun.keluar().catch((e: unknown) => (galat.value = pesanGalat(e)))
    mengirim.value = false
  }

  onMounted(muat)

  return { draf, setuju, memuat, galatMuat, galat, mengirim, muat, kirim, keluar }
}
