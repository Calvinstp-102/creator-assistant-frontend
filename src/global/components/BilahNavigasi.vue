<script setup lang="ts">
// Bilah atas dan menu bawah (HP); halaman ada di antaranya.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useNotifikasiStore } from '../../modules/laporan/stores/notifikasi'
import { modulAktif } from '../app'
import { menuAktif } from '../menu'
import { desain, gantiTema, tema, TEMA } from '../tema'
import IkonGaris from './IkonGaris.vue'

/** Menu hanya untuk yang sudah masuk dan sudah setuju. */
defineProps<{ bermenu: boolean }>()

const notifikasi = useNotifikasiStore()
const rute = useRoute()
const adaNotifikasi = modulAktif('laporan')
const MENU = menuAktif()

const menu = computed(() =>
  MENU.map((m) => ({
    ...m,
    kini:
      rute.path === m.ke ||
      !!m.juga?.includes(rute.path) ||
      (!!m.awalan && rute.path.startsWith(m.awalan)),
  })),
)
const diPengaturan = computed(() => rute.path === '/pengaturan')
const labelLonceng = computed(() =>
  notifikasi.belumDibaca ? `Notifikasi, ${notifikasi.belumDibaca} belum dibaca` : 'Notifikasi',
)
</script>

<template>
  <header v-if="bermenu" class="bilah">
    <div class="merek">
      <span class="lengkap">
        <!-- Bilah desain Pita selalu gelap: cukup logo untuk latar gelap. -->
        <img
          v-if="desain === 'pita'"
          src="../../assets/merek/logo-horizontal_gelap.svg"
          alt="Creator Assistant"
        />
        <template v-else>
          <img
            class="hanya-terang"
            src="../../assets/merek/logo-horizontal_terang.svg"
            alt="Creator Assistant"
          />
          <img
            class="hanya-gelap"
            src="../../assets/merek/logo-horizontal_gelap.svg"
            alt="Creator Assistant"
          />
        </template>
      </span>
      <!-- Versi kecil (di bawah 48 px), bentuk sama persis dengan public/favicon.svg. -->
      <svg class="simbol" width="32" height="32" viewBox="0 0 64 64" role="img">
        <title>Creator Assistant</title>
        <g transform="scale(0.64)">
          <g style="fill: var(--simbol)">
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
        v-if="adaNotifikasi"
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
        :aria-label="`Mode: ${TEMA[tema].toLowerCase()}`"
        :title="`Mode: ${TEMA[tema].toLowerCase()}`"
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
  <slot />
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
  border-bottom: var(--bilah-garis);
  background: var(--bilah-bg);
  color: var(--bilah-ink);
}
.bilah :focus-visible {
  outline-color: var(--bilah-ink);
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
  margin: var(--menu-jarak);
  padding: 0 20px;
  border-radius: var(--menu-sudut);
  text-decoration: none;
  font-weight: 500;
}
.atas a[aria-current] {
  background: var(--menu-bg);
  color: var(--menu-ink);
  box-shadow: var(--menu-bayang);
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
  box-shadow: inset 0 -4px 0 var(--bilah-ink);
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
  color: var(--di-coral);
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
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    padding: 0 4px 14px;
    border-top: var(--dok-garis);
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
    border-top-color: var(--aksen-pita);
    color: var(--aksen-pita);
    font-weight: 800;
  }
}
</style>
