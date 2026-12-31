<script setup lang="ts">
// Halaman sebelum masuk: pita di kiri (di atas pada layar sempit), isian di kanan.
const BILAH = Array.from({ length: 60 }, (_, i) => 6 + ((i * 37) % 43))
</script>

<template>
  <main class="pintu">
    <section class="pita">
      <span class="wide merek">Creator Assistant</span>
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
.merek {
  font-size: 16px;
}
.semboyan {
  margin: 0;
  font-size: clamp(32px, 3.8vw, 52px);
  line-height: 1.05;
}
.semboyan span {
  color: var(--lime);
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
