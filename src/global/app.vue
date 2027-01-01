<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAkunStore } from '../modules/akun/stores/akun'
import type { ModulApp } from './app'
import KeadaanMemuat from './components/KeadaanMemuat.vue'
import KotakGagal from './components/KotakGagal.vue'
import KerangkaHalaman from './kerangka/KerangkaHalaman.vue'
import { useModulStore } from './stores/modul'

const PER_MODUL = import.meta.glob<ModulApp>('../modules/*/app.ts', {
  eager: true,
  import: 'default',
})

const akun = useAkunStore()
const daftarModul = useModulStore()
const modul = Object.entries(PER_MODUL).map(([berkas, m]) => ({
  kode: berkas.split('/').at(-2)!,
  ...m.pasang(),
}))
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
    daftarModul.masukSebagai(id)
    for (const m of modul) {
      m.kosongkan?.()
      if (id !== undefined) m.masukSebagai?.(id)
    }
  },
  { immediate: true },
)

// Biasanya sudah dimuat penjaga rute; ini untuk akun yang masuk tanpa pindah halaman.
watch(
  () => (bermenu.value ? akun.pengguna?.id : undefined),
  (id) => {
    if (id !== undefined && !daftarModul.galat) void daftarModul.pastikan(id)
  },
  { immediate: true },
)

// Sekali per akun untuk tiap modul yang menyala, juga yang baru dinyalakan di Pengaturan.
// Sebelum setuju server menolaknya.
const siap = computed(() => bermenu.value && daftarModul.isi !== null)
watch(
  () =>
    siap.value
      ? modul.filter((m) => daftarModul.nyala(m.kode)).map((m) => `${akun.pengguna!.id} ${m.kode}`)
      : [],
  (kini, lama = []) => {
    for (const m of modul) {
      const kunci = `${akun.pengguna?.id} ${m.kode}`
      if (kini.includes(kunci) && !lama.includes(kunci)) m.sesudahMasuk?.()
    }
  },
  { immediate: true },
)

async function cobaLagi() {
  const alamat = daftarModul.tertahan
  await daftarModul.muat()
  if (daftarModul.isi) await router.push(alamat)
}
</script>

<template>
  <KerangkaHalaman :bermenu="bermenu">
    <main v-if="bermenu && daftarModul.tertahan" :aria-busy="daftarModul.memuat">
      <KeadaanMemuat v-if="daftarModul.memuat">Memuat menu...</KeadaanMemuat>
      <KotakGagal
        v-else
        judul="Menu gagal dimuat"
        :pesan="daftarModul.galat"
        aksi="ulang-modul"
        @ulang="cobaLagi"
      />
    </main>
    <RouterView v-else />
  </KerangkaHalaman>
</template>
