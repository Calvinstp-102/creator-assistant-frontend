import type { ModulApp } from '../../global/app'
import { useChatStore } from './stores/chat'

export const modulTanya: ModulApp = {
  nama: 'tanya',
  menu: [{ ke: '/chat', nama: 'Tanya', ikon: 'tanya', urut: 5 }],
  pasang: () => ({ kosongkan: useChatStore().kosongkan }),
}
