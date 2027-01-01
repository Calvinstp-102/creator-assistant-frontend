<script setup lang="ts">
// Sederhana dan Pita: satu bilah atas. Pita selalu gelap dan bergaris lime (lihat token --bilah-*).
import IkonGaris from '../components/IkonGaris.vue'
import { desain } from '../tema'
import AlatBilah from './AlatBilah.vue'
import MerekAplikasi from './MerekAplikasi.vue'
import { useMenu } from './useMenu'

const { menu } = useMenu()
</script>

<template>
  <header class="bilah">
    <MerekAplikasi :selalu-gelap="desain === 'pita'" />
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
.bilah :focus-visible {
  outline-color: var(--bilah-ink);
}
.atas {
  display: flex;
  gap: 4px;
}
.atas a {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  border-radius: var(--menu-sudut);
  text-decoration: none;
}
.atas a[aria-current] {
  background: var(--menu-bg);
  color: var(--menu-ink);
  box-shadow: var(--menu-bayang);
  font-weight: 600;
}
@media (max-width: 900px) {
  .bilah {
    padding: 0 12px;
  }
  .atas a {
    padding: 0 10px;
  }
}
@media (max-width: 700px) {
  .bilah {
    min-height: 60px;
    padding: 0 6px;
  }
  .atas {
    display: none;
  }
}
</style>
