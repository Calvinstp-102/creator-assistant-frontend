import type { ModulApp } from '../../global/app'
import { useKalenderStore } from './stores/kalender'
import { useRencanaStore } from './stores/rencana'

export const modulRencana: ModulApp = {
  nama: 'rencana',
  // Ide, rencana, dan halaman episode dibuka dari kalender.
  menu: [
    {
      ke: '/kalender',
      nama: 'Episode',
      ikon: 'jadwal',
      urut: 2,
      juga: ['/rencana', '/ide'],
      awalan: '/episode/',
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
