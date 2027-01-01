import type { ModulApp } from '../../global/app'
import { useKalenderStore } from './stores/kalender'
import { useRencanaStore } from './stores/rencana'

export const modulRencana: ModulApp = {
  nama: 'rencana',
  // Halaman episode dibuka dari Jadwal.
  menu: [
    {
      ke: '/kalender',
      nama: 'Jadwal',
      ikon: 'jadwal',
      urut: 2,
      juga: ['/rencana'],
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
