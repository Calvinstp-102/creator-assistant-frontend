<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAkunStore } from '../modules/akun/stores/akun'
import { modulAktif } from './app'
import KerangkaHalaman from './kerangka/KerangkaHalaman.vue'
import { DAFTAR_MODUL } from './menu'

const akun = useAkunStore()
const modul = DAFTAR_MODUL.map((m) => ({ nama: m.nama, ...m.pasang() }))
const rute = useRoute()
const router = useRouter()

/** Menu hanya untuk yang sudah masuk dan sudah setuju. */
const bermenu = computed(() => !!akun.pengguna && !akun.pengguna.perlu_setuju)

// Muat ulang atau tutup tab menghapus ubahan draf dan transkrip.
function tahanTutup(peristiwa: BeforeUnloadEvent) {
  if (modul.some((m) => m.belumDisimpan?.())) peristiwa.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', tahanTutup))
onUnmounted(() => window.removeEventListener('beforeunload', tahanTutup))

// Keluar, hapus akun, atau sesi habis: tinggalkan halaman yang perlu masuk.
// Versi ketentuan naik: tinggalkan juga, ke halaman persetujuan.
watch(
  () => akun.pengguna,
  (pengguna) => {
    if (!rute.meta.perluMasuk) return
    if (pengguna === null) void router.push('/masuk')
    else if (pengguna?.perlu_setuju && rute.path !== '/persetujuan')
      void router.push('/persetujuan')
  },
)

// Isi store milik akun yang sedang masuk saja.
watch(
  () => akun.pengguna?.id,
  (id) => {
    for (const m of modul) {
      m.kosongkan?.()
      if (id !== undefined) m.masukSebagai?.(id)
    }
  },
  { immediate: true },
)

// Dimuat sesudah masuk atau sesudah setuju; sebelum itu server menolaknya.
watch(
  () => (bermenu.value ? akun.pengguna?.id : undefined),
  (id) => {
    if (id === undefined) return
    for (const m of modul) if (modulAktif(m.nama)) m.sesudahMasuk?.()
  },
  { immediate: true },
)
</script>

<template>
  <KerangkaHalaman :bermenu="bermenu">
    <RouterView />
  </KerangkaHalaman>
</template>
