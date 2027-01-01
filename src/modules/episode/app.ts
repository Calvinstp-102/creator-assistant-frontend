import type { ModulApp } from '../../global/app'
import { useDrafStore } from './stores/draf'
import { useEpisodeStore } from './stores/episode'
import { useIdeStore } from './stores/ide'

export const modulEpisode: ModulApp = {
  nama: 'episode',
  menu: [
    {
      ke: '/episode',
      nama: 'Episode',
      ikon: 'jadwal',
      urut: 2,
      juga: ['/kalender', '/rencana', '/ide'],
      awalan: '/episode/',
    },
  ],
  pasang: () => {
    const episode = useEpisodeStore()
    const ide = useIdeStore()
    const draf = useDrafStore()
    return {
      kosongkan: () => {
        episode.kosongkan()
        ide.kosongkan()
      },
      // Draf tidak dikosongkan saat sesi habis; keluar dan hapus akun diurus store akun.
      masukSebagai: draf.masukSebagai,
      belumDisimpan: () => draf.belumDisimpan,
    }
  },
}
