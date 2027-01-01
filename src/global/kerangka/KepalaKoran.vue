<script setup lang="ts">
// Koran data: kepala koran (tanggal, logo, alat) dengan menu di tengah di bawahnya.
import { computed } from 'vue'
import { useAkunStore } from '../../modules/akun/stores/akun'
import gelap from '../../assets/merek/logo-satu-baris_gelap.svg'
import terang from '../../assets/merek/logo-satu-baris_terang.svg'
import { tanggalLengkap } from '../format'
import { hariIniDi } from '../jadwal'
import AlatBilah from './AlatBilah.vue'
import MerekAplikasi from './MerekAplikasi.vue'
import MenuUtama from './MenuUtama.vue'

const akun = useAkunStore()
const tanggal = computed(() => tanggalLengkap(hariIniDi(akun.pengguna?.zona_waktu)))
</script>

<template>
  <header>
    <div class="kepala-koran">
      <span class="mono tanggal">{{ tanggal }}</span>
      <span class="lebar">
        <img class="hanya-terang" :src="terang" alt="Creator Assistant" />
        <img class="hanya-gelap" :src="gelap" alt="Creator Assistant" />
      </span>
      <MerekAplikasi class="sempit" />
      <AlatBilah class="alat-koran" />
    </div>
    <div class="baris-menu">
      <MenuUtama class="menu" />
    </div>
  </header>
</template>

<style scoped>
.kepala-koran {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 14px 40px 10px;
  border-bottom: 1px solid var(--ink);
}
.tanggal {
  font-size: 13px;
  color: var(--mut);
}
.lebar img {
  width: 305px;
  height: auto;
}
.sempit {
  display: none;
}
.alat-koran {
  justify-self: end;
}
.baris-menu {
  margin: 0 40px;
  border-bottom: var(--bilah-garis);
}
.menu {
  justify-content: center;
  gap: 0 24px;
}
.menu :deep(.butir[aria-current]) {
  color: var(--menu-ink);
  box-shadow: var(--menu-bayang);
  font-weight: 700;
}
@media (max-width: 900px) {
  .lebar img {
    width: 240px;
  }
  .menu {
    gap: 0 4px;
  }
}
@media (max-width: 700px) {
  .kepala-koran {
    display: flex;
    justify-content: space-between;
    padding: 8px 6px;
  }
  .tanggal,
  .lebar,
  .baris-menu {
    display: none;
  }
  .sempit {
    display: block;
  }
}
</style>
