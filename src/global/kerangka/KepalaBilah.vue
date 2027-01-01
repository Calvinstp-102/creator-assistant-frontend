<script setup lang="ts">
// Sederhana dan Pita: satu bilah atas. Pita selalu gelap dan bergaris lime (lihat token --bilah-*).
import { desain } from '../tema'
import AlatBilah from './AlatBilah.vue'
import MerekAplikasi from './MerekAplikasi.vue'
import MenuUtama from './MenuUtama.vue'
</script>

<template>
  <header class="bilah">
    <MerekAplikasi :selalu-gelap="desain === 'pita'" />
    <MenuUtama class="menu" />
    <AlatBilah />
  </header>
</template>

<style scoped>
.bilah {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 68px;
  padding: 0 40px;
  border-bottom: var(--bilah-garis);
  background: var(--bilah-bg);
  color: var(--bilah-ink);
}
.menu :deep(.butir:focus-visible) {
  outline-color: var(--bilah-ink);
}
.menu {
  gap: 4px;
}
.menu :deep(.butir[aria-current]) {
  background: var(--menu-bg);
  color: var(--menu-ink);
  box-shadow: var(--menu-bayang);
  font-weight: 600;
}
/* Lima menu tidak muat sebaris dengan logo: turun ke baris sendiri. */
@media (max-width: 1100px) {
  .bilah {
    flex-wrap: wrap;
    gap: 0 12px;
    padding: 6px 12px;
  }
  .menu {
    order: 3;
    flex-basis: 100%;
    justify-content: center;
  }
}
@media (max-width: 700px) {
  .bilah {
    min-height: 60px;
    padding: 0 6px;
  }
}
</style>
