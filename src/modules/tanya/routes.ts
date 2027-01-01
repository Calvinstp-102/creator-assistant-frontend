import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import ChatView from './views/ChatView.vue'

export default bingkai(App, [{ path: '/chat', component: ChatView, meta: { perluMasuk: true } }])
