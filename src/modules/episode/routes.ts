import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import DaftarEpisodeView from './views/DaftarEpisodeView.vue'
import EpisodeView from './views/EpisodeView.vue'
import IdeView from './views/IdeView.vue'

export const ruteEpisode = bingkai(App, [
  { path: '/episode', component: DaftarEpisodeView, meta: { perluMasuk: true } },
  { path: '/ide', component: IdeView, meta: { perluMasuk: true } },
  { path: '/episode/:id', component: EpisodeView, meta: { perluMasuk: true } },
])
