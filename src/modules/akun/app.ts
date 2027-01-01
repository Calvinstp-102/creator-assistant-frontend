import type { ModulApp } from '../../global/app'
import { usePengaturanStore } from './stores/pengaturan'

export const modulAkun: ModulApp = {
  nama: 'akun',
  // Store akun tidak dikosongkan: dialah penanda akun yang sedang masuk.
  pasang: () => ({ kosongkan: usePengaturanStore().kosongkan }),
}
