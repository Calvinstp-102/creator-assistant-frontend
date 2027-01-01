import type { ModulApp } from '../../global/app'
import { useDashboardStore } from './stores/dashboard'
import { useSusunanStore } from './stores/susunan'

export default {
  pasang: () => {
    const angka = useDashboardStore()
    const susunan = useSusunanStore()
    return {
      kosongkan: () => {
        angka.kosongkan()
        susunan.kosongkan()
      },
      belumDisimpan: () => susunan.berubah,
    }
  },
} satisfies ModulApp
