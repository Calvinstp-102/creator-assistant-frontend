import type { ModulApp } from '../../global/app'
import { useKanalStore } from './stores/kanal'

export const modulKanal: ModulApp = {
  nama: 'kanal',
  menu: [{ ke: '/kanal', nama: 'Kanal', ikon: 'kanal', urut: 4 }],
  pasang: () => ({ kosongkan: useKanalStore().kosongkan }),
}
