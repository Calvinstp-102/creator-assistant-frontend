<script setup lang="ts">
// Halaman-halaman di dalam satu menu, sebagai pilihan bersambung.
defineProps<{
  label: string
  kini: string
  tab: readonly { kunci: string; nama: string; ke: string }[]
}>()
</script>

<template>
  <nav class="tab-bagian" :aria-label="label">
    <!-- RouterLink menandai aria-current tanpa melihat query, jadi ditandai sendiri. -->
    <RouterLink v-for="t in tab" :key="t.kunci" v-slot="{ href, navigate }" :to="t.ke" custom>
      <a :href="href" :aria-current="kini === t.kunci ? 'page' : undefined" @click="navigate">
        {{ t.nama }}
      </a>
    </RouterLink>
  </nav>
</template>

<style scoped>
.tab-bagian {
  display: inline-flex;
  flex-wrap: wrap;
  max-width: 100%;
  margin-bottom: 1.25rem;
  overflow: hidden;
  border: 2px solid var(--ink);
  border-radius: var(--sudut-tombol);
}
a {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  text-decoration: none;
}
a:focus-visible {
  outline-offset: -5px;
}
a[aria-current] {
  background: var(--ink);
  color: var(--bg);
  font-weight: 600;
}
@media (max-width: 700px) {
  a {
    padding: 0 10px;
  }
}
</style>
