import type { ModulApp } from '../../global/app'
import { useKanalStore } from './stores/kanal'

export default {
  pasang: () => ({ kosongkan: useKanalStore().kosongkan }),
} satisfies ModulApp
