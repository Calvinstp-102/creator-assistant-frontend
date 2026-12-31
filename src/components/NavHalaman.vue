<script setup lang="ts">
import { angka } from '../format'

defineProps<{ halaman: number; totalHalaman: number; total: number; sibuk: boolean }>()
defineEmits<{ ke: [halaman: number] }>()
</script>

<template>
  <nav class="halaman" aria-label="Halaman daftar">
    <button
      type="button"
      data-aksi="sebelumnya"
      :disabled="sibuk || halaman <= 1"
      @click="$emit('ke', halaman - 1)"
    >
      Sebelumnya
    </button>
    <span>Halaman {{ halaman }} dari {{ totalHalaman }} ({{ angka(total) }} item)</span>
    <button
      type="button"
      data-aksi="berikutnya"
      :disabled="sibuk || halaman >= totalHalaman"
      @click="$emit('ke', halaman + 1)"
    >
      Berikutnya
    </button>
  </nav>
</template>

<style scoped>
.halaman {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  margin: 0.75rem 0;
}
</style>
