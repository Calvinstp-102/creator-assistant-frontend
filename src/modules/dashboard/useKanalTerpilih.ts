// Kanal yang sedang dilihat, dipakai bersama halaman Data dan angkanya. Tidak memanggil API.
import { computed } from 'vue'
import { useKanalStore } from '../kanal/stores/kanal'
import { useDashboardStore } from './stores/dashboard'

export function useKanalTerpilih() {
  const kanal = useKanalStore()
  const dashboard = useDashboardStore()

  const daftar = computed(() => (kanal.keadaan.jenis === 'berhasil' ? kanal.keadaan.daftar : []))
  const dipilih = computed(
    () => daftar.value.find((k) => k.id === dashboard.kanalId) ?? daftar.value[0],
  )

  return { kanal, daftar, dipilih }
}
