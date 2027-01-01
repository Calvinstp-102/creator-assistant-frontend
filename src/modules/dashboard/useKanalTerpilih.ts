// Kanal yang sedang dilihat, dipakai bersama halaman Hari ini, Angka, dan Kanal. Tidak memanggil API.
import { computed } from 'vue'
import { useKanalStore } from '../kanal/stores/kanal'
import { useDashboardStore } from './stores/dashboard'

export function useKanalTerpilih() {
  const kanal = useKanalStore()
  const dashboard = useDashboardStore()

  const daftar = computed(() => (kanal.keadaan.jenis === 'berhasil' ? kanal.keadaan.daftar : []))
  /** Kosong bila belum ada yang dibuka. */
  const dibuka = computed(() => daftar.value.find((k) => k.id === dashboard.kanalId))
  const dipilih = computed(() => dibuka.value ?? daftar.value[0])

  return { kanal, daftar, dibuka, dipilih }
}
