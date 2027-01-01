import type { ModulApp } from '../../global/app'
import { useKanalStore } from './stores/kanal'

export const modulKanal: ModulApp = {
  nama: 'kanal',
  // Dengan Dashboard, halaman ini dibuka dari tab halaman Data.
  menu: [{ ke: '/kanal', nama: 'Kanal', ikon: 'kanal', urut: 4, tanpa: 'dashboard' }],
  pasang: () => ({ kosongkan: useKanalStore().kosongkan }),
}
