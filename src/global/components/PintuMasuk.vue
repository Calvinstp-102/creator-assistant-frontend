<script setup lang="ts">
// Halaman sebelum masuk: pita di kiri (di atas pada layar sempit), isian di kanan.
import { computed } from 'vue'
import { desain, PITA_GELAP } from '../tema'

const pitaGelap = computed(() => PITA_GELAP.includes(desain.value))
const BILAH = Array.from({ length: 60 }, (_, i) => 6 + ((i * 37) % 43))
</script>

<template>
  <main class="pintu">
    <section class="pita">
      <!-- Pita yang gelap di kedua mode memakai satu logo; selebihnya mengikuti mode. -->
      <img
        v-if="pitaGelap"
        class="merek"
        src="../../assets/merek/logo-horizontal_gelap.svg"
        alt="Creator Assistant"
      />
      <template v-else>
        <img
          class="merek hanya-terang"
          src="../../assets/merek/logo-horizontal_terang.svg"
          alt="Creator Assistant"
        />
        <img
          class="merek hanya-gelap"
          src="../../assets/merek/logo-horizontal_gelap.svg"
          alt="Creator Assistant"
        />
      </template>
      <p class="wide semboyan">
        Rencanakan.<br />Siapkan.<br />Terbitkan.<br /><span>Tumbuh.</span>
      </p>
      <svg viewBox="0 0 390 60" preserveAspectRatio="none" aria-hidden="true">
        <rect
          v-for="(tinggi, i) in BILAH"
          :key="i"
          :x="i * 6.5"
          :y="30 - tinggi / 2"
          width="3.6"
          :height="tinggi"
        />
      </svg>
    </section>
    <section class="isi">
      <slot />
      <nav class="tautan-lain" aria-label="Kebijakan">
        <a href="/privasi" target="_blank" rel="noopener">Kebijakan privasi</a>
        <a href="/ketentuan" target="_blank" rel="noopener">Ketentuan</a>
      </nav>
    </section>
  </main>
</template>

<style scoped>
.pintu {
  display: flex;
  max-width: none;
  min-height: 100dvh;
  padding: 0;
}
section {
  flex: 1;
  min-width: 0;
  padding: 40px 56px;
}
.pita {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 32px;
  background: var(--tape);
  color: var(--tapeink);
}
/* Lebar 232 px: simbol di atas 48 px. Margin negatif meratakan ruang kosong bawaan berkas. */
.merek {
  align-self: flex-start;
  width: 232px;
  height: auto;
  margin: -12px 0 0 -12px;
}
.semboyan {
  margin: 0;
  font-size: clamp(32px, 3.8vw, 52px);
  line-height: 1.05;
}
.semboyan span {
  color: var(--aksen-pita);
}
svg {
  width: 100%;
  max-width: 520px;
  height: 60px;
  fill: var(--tapemut);
}
.isi {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 16px;
}
.isi > :deep(*) {
  width: 100%;
  max-width: 30rem;
  margin: 0;
}
@media (max-width: 700px) {
  /* Tanpa dok bawah sebelum masuk. */
  .pintu {
    flex-direction: column;
    margin-bottom: -82px;
  }
  section {
    flex: none;
    padding: 24px 18px;
  }
  .pita {
    gap: 16px;
  }
  svg {
    display: none;
  }
}
</style>
