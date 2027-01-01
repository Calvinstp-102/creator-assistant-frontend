<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import IkonGaris from './components/IkonGaris.vue'
import { useAkunStore } from './stores/akun'
import { useChatStore } from './stores/chat'
import { useDashboardStore } from './stores/dashboard'
import { useDrafStore } from './stores/draf'
import { useEpisodeStore } from './stores/episode'
import { useIdeStore } from './stores/ide'
import { useKalenderStore } from './stores/kalender'
import { useKanalStore } from './stores/kanal'
import { useLaporanStore } from './stores/laporan'
import { useNotifikasiStore } from './stores/notifikasi'
import { usePengaturanStore } from './stores/pengaturan'
import { useRencanaStore } from './stores/rencana'
import { gantiTema, tema, TEMA } from './tema'

const akun = useAkunStore()
const notifikasi = useNotifikasiStore()
const chat = useChatStore()
const kalender = useKalenderStore()
const episode = useEpisodeStore()
const ide = useIdeStore()
const rencana = useRencanaStore()
const draf = useDrafStore()
const kanal = useKanalStore()
const dashboard = useDashboardStore()
const laporan = useLaporanStore()
const pengaturan = usePengaturanStore()
const rute = useRoute()
const router = useRouter()

/** Menu hanya untuk yang sudah masuk dan sudah setuju. */
const bermenu = computed(() => !!akun.pengguna && !akun.pengguna.perlu_setuju)

/** Halaman yang tidak punya tombol sendiri menyalakan induknya. */
const MENU = [
  { ke: '/', nama: 'Hari ini', ikon: 'hari', juga: [] },
  { ke: '/kalender', nama: 'Jadwal', ikon: 'jadwal', juga: ['/rencana'] },
  { ke: '/ide', nama: 'Ide', ikon: 'ide', juga: [] },
  { ke: '/kanal', nama: 'Kanal', ikon: 'kanal', juga: [] },
  { ke: '/chat', nama: 'Tanya', ikon: 'tanya', juga: [] },
] as const

const menu = computed(() =>
  MENU.map((m) => ({
    ...m,
    kini:
      rute.path === m.ke ||
      (m.juga as readonly string[]).includes(rute.path) ||
      (m.ke === '/kalender' && rute.path.startsWith('/episode/')),
  })),
)
const diPengaturan = computed(() => rute.path === '/pengaturan')
const labelLonceng = computed(() =>
  notifikasi.belumDibaca ? `Notifikasi, ${notifikasi.belumDibaca} belum dibaca` : 'Notifikasi',
)

// Muat ulang atau tutup tab menghapus ubahan draf dan transkrip.
function tahanTutup(peristiwa: BeforeUnloadEvent) {
  if (draf.belumDisimpan) peristiwa.preventDefault()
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
    kanal.kosongkan()
    dashboard.kosongkan()
    laporan.kosongkan()
    pengaturan.kosongkan()
    // Draf tidak dikosongkan saat sesi habis; keluar dan hapus akun diurus stores/akun.ts.
    if (id !== undefined) {
      draf.masukSebagai(id)
    }
  },
  { immediate: true },
)

// Dimuat sesudah masuk atau sesudah setuju; sebelum itu server menolaknya.
watch(
  () => (bermenu.value ? akun.pengguna?.id : undefined),
  (id) => {
    if (id !== undefined) void notifikasi.muat()
  },
  { immediate: true },
)
</script>

<template>
  <header v-if="bermenu" class="bilah">
    <div class="merek">
      <span class="lengkap">
        <img
          class="hanya-terang"
          src="./assets/merek/logo-horizontal_terang.svg"
          alt="Creator Assistant"
        />
        <img
          class="hanya-gelap"
          src="./assets/merek/logo-horizontal_gelap.svg"
          alt="Creator Assistant"
        />
      </span>
      <!-- Versi kecil (di bawah 48 px), bentuk sama persis dengan public/favicon.svg. -->
      <svg class="simbol" width="32" height="32" viewBox="0 0 64 64" role="img">
        <title>Creator Assistant</title>
        <g transform="scale(0.64)">
          <g style="fill: light-dark(#11130f, #f2f4ec)">
            <path
              d="M50.000 6.000A44 44 0 0 1 86.043 24.763L69.660 36.234A24 24 0 0 0 50.000 26.000Z"
            />
            <path
              d="M91.846 36.403A44 44 0 0 1 85.140 76.480L69.167 64.444A24 24 0 0 0 72.825 42.584Z"
            />
            <path
              d="M75.863 85.597A44 44 0 0 1 35.675 91.603L42.186 72.692A24 24 0 0 0 64.107 69.416Z"
            />
            <path
              d="M24.137 85.597A44 44 0 0 1 6.007 49.232L26.004 49.581A24 24 0 0 0 35.893 69.416Z"
            />
          </g>
          <path
            fill="#C8F532"
            d="M3.398 34.858A49 49 0 0 1 35.674 3.141L43.860 29.918A21 21 0 0 0 30.028 43.511Z"
          />
        </g>
      </svg>
    </div>
    <nav class="atas" aria-label="Utama">
      <RouterLink
        v-for="m in menu"
        :key="m.ke"
        :to="m.ke"
        :aria-current="m.kini ? 'page' : undefined"
      >
        <IkonGaris :nama="m.ikon" :ukuran="18" />{{ m.nama }}
      </RouterLink>
    </nav>
    <div class="alat">
      <RouterLink
        to="/notifikasi"
        class="ib"
        :aria-label="labelLonceng"
        :aria-current="rute.path === '/notifikasi' ? 'page' : undefined"
      >
        <IkonGaris nama="lonceng" />
        <span v-if="notifikasi.belumDibaca" class="titik" aria-hidden="true">
          {{ notifikasi.belumDibaca }}
        </span>
      </RouterLink>
      <button
        type="button"
        class="ib tema"
        data-aksi="tema"
        :aria-label="`Tema: ${TEMA[tema].toLowerCase()}`"
        :title="`Tema: ${TEMA[tema].toLowerCase()}`"
        @click="gantiTema"
      >
        <IkonGaris :nama="tema" />
      </button>
      <RouterLink
        to="/pengaturan"
        class="ib"
        aria-label="Pengaturan dan akun"
        :aria-current="diPengaturan ? 'page' : undefined"
      >
        <IkonGaris nama="atur" />
      </RouterLink>
    </div>
  </header>
  <RouterView />
  <nav v-if="bermenu" class="dok" aria-label="Utama, bawah">
    <RouterLink
      v-for="m in menu"
      :key="m.ke"
      :to="m.ke"
      :aria-current="m.kini ? 'page' : undefined"
    >
      <IkonGaris :nama="m.ikon" />{{ m.nama }}
    </RouterLink>
  </nav>
</template>

<style scoped>
.bilah {
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 24px;
  padding: 0 56px;
  min-height: 76px;
  border-bottom: 2px solid var(--ink);
}
.merek {
  display: flex;
  align-items: center;
  flex: none;
}
/* Berkasnya sudah memuat ruang kosong; lebar minimum logo mendatar 120 px. */
.lengkap img {
  width: 173px;
  height: auto;
}
.simbol {
  display: none;
}
.atas {
  display: flex;
  gap: 4px;
}
.atas a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 20px;
  text-decoration: none;
  font-weight: 500;
}
.atas a[aria-current] {
  background: var(--lime);
  color: var(--di-terang);
  font-weight: 800;
}
.alat {
  display: flex;
  align-items: center;
  gap: 2px;
}
.ib {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
}
.ib[aria-current] {
  box-shadow: inset 0 -4px 0 var(--ink);
}
.titik {
  position: absolute;
  top: 5px;
  right: 3px;
  min-width: 18px;
  padding: 0 4px;
  line-height: 18px;
  border-radius: 9px;
  background: var(--coral);
  color: var(--di-terang);
  font-size: 11px;
  font-weight: 600;
  text-align: center;
}
.dok {
  display: none;
}

@media (max-width: 1100px) {
  .bilah {
    gap: 12px;
    padding: 0 18px;
  }
  .lengkap {
    display: none;
  }
  .simbol {
    display: block;
  }
  .atas a {
    padding: 0 10px;
  }
}
@media (max-width: 700px) {
  .bilah {
    padding: 0 8px 0 18px;
    min-height: 64px;
    border: 0;
  }
  .lengkap {
    display: block;
  }
  .lengkap img {
    width: 160px;
  }
  .simbol {
    display: none;
  }
  .bilah {
    padding-left: 6px;
  }
  .atas,
  .tema {
    display: none;
  }
  .dok {
    position: fixed;
    inset: auto 0 0;
    z-index: 9;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    padding: 0 4px 14px;
    background: var(--tape);
    color: var(--tapeink);
  }
  .dok a {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 64px;
    border-top: 4px solid transparent;
    font-size: 11px;
    text-decoration: none;
  }
  .dok a[aria-current] {
    border-top-color: var(--lime);
    color: var(--lime);
    font-weight: 800;
  }
}
</style>
