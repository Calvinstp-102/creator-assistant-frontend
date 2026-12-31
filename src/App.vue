<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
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

// Di layar sempit, menu selain tiga yang utama dilipat di "Lainnya".
const lainnya = ref(false)
watch(
  () => rute.fullPath,
  () => (lainnya.value = false),
)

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
  <nav v-if="akun.pengguna" class="menu" aria-label="Menu utama" @keydown.esc="lainnya = false">
    <b class="merek">Creator Assistant</b>
    <RouterLink to="/dashboard">Dashboard</RouterLink>
    <RouterLink to="/kalender">Kalender</RouterLink>
    <RouterLink to="/chat">Chat</RouterLink>
    <button
      type="button"
      class="tombol-lain"
      aria-controls="menu-lain"
      :aria-expanded="lainnya"
      @click="lainnya = !lainnya"
    >
      Lainnya<template v-if="notifikasi.belumDibaca">
        ({{ notifikasi.belumDibaca }})<span class="sr"> notifikasi belum dibaca</span></template
      >
    </button>
    <div id="menu-lain" class="lain" :class="{ terbuka: lainnya }">
      <RouterLink to="/ide">Ide</RouterLink>
      <RouterLink to="/rencana">Rencana</RouterLink>
      <RouterLink to="/laporan">Laporan</RouterLink>
      <RouterLink to="/notifikasi" class="kanan">
        Notifikasi<template v-if="notifikasi.belumDibaca">
          ({{ notifikasi.belumDibaca }} belum dibaca)</template
        >
      </RouterLink>
      <RouterLink to="/kanal">Kanal</RouterLink>
      <RouterLink to="/pengaturan">Pengaturan</RouterLink>
      <RouterLink to="/akun">Akun</RouterLink>
    </div>
  </nav>
  <RouterView />
</template>

<style scoped>
.menu {
  display: flex;
  align-items: stretch;
  padding: 0 1.25rem;
  gap: 0.15rem;
  background: var(--kopi);
  color: var(--menu-teks);
  font-family: var(--sempit);
  border-bottom: 4px solid var(--kunyit);
}
.merek {
  align-self: center;
  padding-right: 1.2rem;
  font-size: 1.1rem;
  color: var(--kunyit);
}
.lain {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.15rem;
}
a {
  display: flex;
  align-items: center;
  padding: 0.8rem 0.7rem;
  color: var(--menu-teks);
  text-decoration: none;
}
a.router-link-active {
  background: var(--papan);
  color: var(--tinta);
  font-weight: 600;
}
.kanan {
  margin-left: auto;
}
.menu :focus-visible {
  outline-color: var(--kunyit);
  outline-offset: -3px;
}
a.router-link-active:focus-visible {
  outline-color: var(--fokus);
}
.tombol-lain {
  display: none;
}

@media (max-width: 1000px) {
  .menu {
    position: fixed;
    inset: auto 0 0;
    z-index: 9;
    padding: 0;
    gap: 0;
    border-bottom: 0;
    border-top: 4px solid var(--kunyit);
  }
  .merek {
    display: none;
  }
  .menu > a,
  .tombol-lain {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-height: 56px;
    padding: 0.5rem 0.2rem;
  }
  .tombol-lain {
    background: none;
    border: 0;
    border-radius: 0;
    color: var(--menu-teks);
  }
  .menu .tombol-lain:hover,
  .menu .tombol-lain[aria-expanded='true'] {
    background: var(--tinta);
  }
  .lain {
    display: none;
    position: absolute;
    inset: auto 0 100% 0;
    max-height: 70vh;
    overflow-y: auto;
    flex-direction: column;
    flex-wrap: nowrap;
    background: var(--kopi);
    border-top: 4px solid var(--kunyit);
  }
  .lain.terbuka {
    display: flex;
  }
  .kanan {
    margin-left: 0;
  }
}
</style>
