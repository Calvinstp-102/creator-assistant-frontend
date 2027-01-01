<script setup lang="ts">
// Warung pop: bilah samping. Di layar sempit menjadi bilah atas.
import IkonGaris from '../components/IkonGaris.vue'
import AlatBilah from './AlatBilah.vue'
import MerekAplikasi from './MerekAplikasi.vue'
import { useMenu } from './useMenu'

const { menu } = useMenu()
</script>

<template>
  <header class="samping">
    <MerekAplikasi />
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
.samping {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px 18px;
  border-right: var(--bilah-garis);
  background: var(--bilah-bg);
  color: var(--bilah-ink);
}
.atas {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.atas a {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 16px;
  border: 2.5px solid transparent;
  border-radius: var(--menu-sudut);
  font-weight: 600;
  text-decoration: none;
}
.atas a[aria-current] {
  border-color: var(--ink);
  background: var(--menu-bg);
  color: var(--menu-ink);
  box-shadow: var(--menu-bayang);
  font-weight: 800;
}
@media (max-width: 900px) {
  .samping {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 12px;
    border-right: 0;
    border-bottom: var(--bilah-garis);
  }
  .atas {
    flex-direction: row;
  }
  .atas a {
    padding: 0 10px;
  }
}
@media (max-width: 700px) {
  .samping {
    padding: 8px 6px;
  }
  .atas {
    display: none;
  }
}
</style>
