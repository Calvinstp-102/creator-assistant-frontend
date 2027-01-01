import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { modulAktif } from '../../global/app'
import { api as apiTanya } from '../tanya/api'
import { useChatStore } from '../tanya/stores/chat'

export function useKotakTanya() {
  const chat = useChatStore()
  const router = useRouter()
  const adaTanya = modulAktif('tanya')

  const tanya = ref('')
  async function kirimTanya() {
    const isi = tanya.value.trim()
    if (isi) chat.titipkan(isi)
    await router.push('/chat')
    if (!isi) return
    // Kuota habis: pertanyaan tetap di kotak, percakapan kosong tidak dibuat.
    const tersedia = await apiTanya.kuota().then(
      ({ data }) => data.tersedia,
      () => true,
    )
    // Selagi menunggu, pengguna bisa sudah mengubah pertanyaan atau pindah percakapan.
    if (tersedia && chat.dipilih === null && chat.titipan === isi) await chat.kirimTitipan()
  }

  return { adaTanya, tanya, kirimTanya }
}
