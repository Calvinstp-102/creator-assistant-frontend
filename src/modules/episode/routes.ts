import { bingkai } from '../../global/bingkai'
import App from './app.vue'
import EpisodeView from './views/EpisodeView.vue'
import IdeView from './views/IdeView.vue'

export const ruteEpisode = bingkai(App, [
  { path: '/ide', component: IdeView, meta: { perluMasuk: true } },
  { path: '/episode/:id', component: EpisodeView, meta: { perluMasuk: true } },
])
