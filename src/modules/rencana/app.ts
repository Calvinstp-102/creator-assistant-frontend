import type { ModulApp } from '../../global/app'
import { useKalenderStore } from './stores/kalender'
import { useRencanaStore } from './stores/rencana'

export default {
  pasang: () => {
    const kalender = useKalenderStore()
    const rencana = useRencanaStore()
    return {
      kosongkan: () => {
        kalender.kosongkan()
        rencana.kosongkan()
      },
    }
  },
} satisfies ModulApp
