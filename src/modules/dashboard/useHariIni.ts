import { onMounted } from 'vue'
import { useKotakTanya } from './useKotakTanya'
import { usePekerjaan } from './usePekerjaan'
import { useRingkasanKanal } from './useRingkasanKanal'

export function useHariIni() {
  const pekerjaan = usePekerjaan()
  const ringkasan = useRingkasanKanal()
  const kotakTanya = useKotakTanya()

  onMounted(() => Promise.all([ringkasan.muatKanal(), pekerjaan.muatPekerjaan()]))

  return { ...pekerjaan, ...ringkasan, ...kotakTanya }
}
