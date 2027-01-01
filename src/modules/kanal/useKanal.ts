import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { modulAktif } from '../../global/app'
import { useKanalStore } from './stores/kanal'

export function useKanal() {
  const kanal = useKanalStore()
  const route = useRoute()

  /** Selain laporan (bila modulnya aktif), semuanya Sambungan, termasuk hasil izin Google. */
  const tab = computed(() =>
    route.query.tab === 'laporan' && modulAktif('laporan') ? 'laporan' : 'sambungan',
  )

  onMounted(kanal.muat)

  return { tab }
}
