<script setup lang="ts">
// Bingkai halaman publik kebijakan privasi dan ketentuan.
import { onMounted, useTemplateRef } from 'vue'
import { BERLAKU_SEJAK } from '../ketentuan'

defineProps<{ judul: string }>()

const kepala = useTemplateRef<HTMLHeadingElement>('kepala')
// Datang dari bawah halaman lain: mulai lagi dari judul.
onMounted(() => kepala.value?.focus())
</script>

<template>
  <main class="kebijakan">
    <nav class="tautan-lain" aria-label="Halaman kebijakan">
      <RouterLink to="/">Kembali ke aplikasi</RouterLink>
      <RouterLink to="/privasi">Kebijakan privasi</RouterLink>
      <RouterLink to="/ketentuan">Ketentuan</RouterLink>
    </nav>
    <article class="lembar">
      <h1 ref="kepala" tabindex="-1">{{ judul }}</h1>
      <p class="kecil">Creator Assistant. Berlaku mulai {{ BERLAKU_SEJAK }}.</p>
      <slot />
    </article>
  </main>
</template>

<style scoped>
.kebijakan {
  max-width: 46rem;
}
article {
  padding: 1.25rem 1.5rem;
}
article :deep(h2) {
  margin-top: 1.75rem;
}
article :deep(li) {
  margin-bottom: 0.35rem;
}
</style>
