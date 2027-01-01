import type { ModulApp } from '../../global/app'
import { useKalenderStore } from './stores/kalender'
import { useRencanaStore } from './stores/rencana'

export const modulRencana: ModulApp = {
  nama: 'rencana',
  // Dengan modul Episode, menu Episode membuka daftarnya (lihat episode/app.ts).
  menu: [
    {
      ke: '/kalender',
      nama: 'Episode',
      ikon: 'jadwal',
      urut: 2,
      juga: ['/rencana'],
      tanpa: 'episode',
    },
  ],
  pasang: () => {
    const kalender = useKalenderStore()
    const rencana = useRencanaStore()
    return {
      kosongkan: () => {
        kalender.kosongkan()
        rencana.kosongkan()
      },
    }
  },
}
