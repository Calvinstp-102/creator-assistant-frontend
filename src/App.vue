<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAkunStore } from './stores/akun'
import { useChatStore } from './stores/chat'
import { useDrafStore } from './stores/draf'
import { useEpisodeStore } from './stores/episode'
import { useIdeStore } from './stores/ide'
import { useKalenderStore } from './stores/kalender'
import { useNotifikasiStore } from './stores/notifikasi'
import { useRencanaStore } from './stores/rencana'

const akun = useAkunStore()
const notifikasi = useNotifikasiStore()
const chat = useChatStore()
const kalender = useKalenderStore()
const episode = useEpisodeStore()
const ide = useIdeStore()
const rencana = useRencanaStore()
const draf = useDrafStore()
const rute = useRoute()
const router = useRouter()

// Muat ulang atau tutup tab menghapus ubahan draf dan transkrip.
function tahanTutup(peristiwa: BeforeUnloadEvent) {
  if (draf.belumDisimpan) peristiwa.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', tahanTutup))
onUnmounted(() => window.removeEventListener('beforeunload', tahanTutup))

// Keluar, hapus akun, atau sesi habis: tinggalkan halaman yang perlu masuk.
watch(
  () => akun.pengguna,
  (pengguna) => {
    if (pengguna === null && rute.meta.perluMasuk) void router.push('/masuk')
  },
)

// Jumlah di menu milik akun yang sedang masuk saja.
watch(
  () => akun.pengguna?.id,
  (id) => {
    notifikasi.kosongkan()
    chat.kosongkan()
    kalender.kosongkan()
    episode.kosongkan()
    ide.kosongkan()
    rencana.kosongkan()
    // Draf tidak dikosongkan saat sesi habis; keluar dan hapus akun diurus stores/akun.ts.
    if (id !== undefined) {
      draf.masukSebagai(id)
      void notifikasi.muat()
    }
  },
  { immediate: true },
)
</script>

<template>
  <nav v-if="akun.pengguna" aria-label="Menu utama">
    <RouterLink to="/dashboard">Dashboard</RouterLink>
    <RouterLink to="/chat">Chat</RouterLink>
    <RouterLink to="/ide">Ide</RouterLink>
    <RouterLink to="/rencana">Rencana</RouterLink>
    <RouterLink to="/laporan">Laporan</RouterLink>
    <RouterLink to="/notifikasi">
      Notifikasi<template v-if="notifikasi.belumDibaca">
        ({{ notifikasi.belumDibaca }} belum dibaca)</template
      >
    </RouterLink>
    <RouterLink to="/kalender">Kalender</RouterLink>
    <RouterLink to="/kanal">Kanal</RouterLink>
    <RouterLink to="/pengaturan">Pengaturan</RouterLink>
    <RouterLink to="/akun">Akun</RouterLink>
  </nav>
  <RouterView />
</template>

<style scoped>
nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
}
</style>
