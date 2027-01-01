// Menu dari app.ts tiap modul aktif, urut seperti tampil di layar.
import { modulDashboard } from '../modules/dashboard/app'
import { modulEpisode } from '../modules/episode/app'
import { modulKanal } from '../modules/kanal/app'
import { modulRencana } from '../modules/rencana/app'
import { modulTanya } from '../modules/tanya/app'
import { modulAkun } from '../modules/akun/app'
import { modulLaporan } from '../modules/laporan/app'
import { modulAktif, type ModulApp } from './app'

export const DAFTAR_MODUL: ModulApp[] = [
  modulAkun,
  modulKanal,
  modulDashboard,
  modulLaporan,
  modulTanya,
  modulRencana,
  modulEpisode,
]

export const menuAktif = () =>
  DAFTAR_MODUL.filter((m) => modulAktif(m.nama))
    .flatMap((m) => m.menu ?? [])
    .filter((m) => !m.tanpa || !modulAktif(m.tanpa))
    .sort((a, b) => a.urut - b.urut)
