<script setup lang="ts">
// Warung pop: bilah samping. Di layar sempit menjadi bilah atas.
import AlatBilah from './AlatBilah.vue'
import MerekAplikasi from './MerekAplikasi.vue'
import MenuUtama from './MenuUtama.vue'
</script>

<template>
  <header class="samping">
    <MerekAplikasi />
    <MenuUtama class="menu" />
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
.menu {
  gap: 10px;
}
.menu :deep(.butir) {
  min-height: 48px;
  border: 2.5px solid transparent;
  font-weight: 600;
}
.menu :deep(.butir[aria-current]) {
  border-color: var(--ink);
  background: var(--menu-bg);
  color: var(--menu-ink);
  box-shadow: var(--menu-bayang);
  font-weight: 800;
}
/* Di bilah samping sub menu mendorong menu di bawahnya, tidak melayang. */
@media (min-width: 901px) {
  .menu {
    flex-direction: column;
  }
  .menu :deep(.butir) {
    width: 100%;
  }
  .menu :deep(.panah) {
    margin-left: auto;
  }
  .menu :deep(.sub) {
    position: static;
    min-width: 0;
    margin: 6px 0 0 16px;
  }
}
@media (max-width: 900px) {
  .samping {
    flex-flow: row wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 12px;
    padding: 8px 12px;
    border-right: 0;
    border-bottom: var(--bilah-garis);
  }
  .menu {
    order: 3;
    flex-basis: 100%;
    justify-content: center;
    gap: 4px;
  }
}
@media (max-width: 700px) {
  .samping {
    padding: 8px 6px;
  }
}
</style>
