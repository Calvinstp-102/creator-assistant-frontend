import type { ModulApp } from '../../global/app'
import { useChatStore } from './stores/chat'

export default {
  pasang: () => ({ kosongkan: useChatStore().kosongkan }),
} satisfies ModulApp
