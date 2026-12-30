<script setup lang="ts">
import { angka } from '../format'

defineProps<{ halaman: number; totalHalaman: number; total: number; sibuk: boolean }>()
defineEmits<{ ke: [halaman: number] }>()
</script>

<template>
  <nav aria-label="Halaman daftar">
    <button
      type="button"
      data-aksi="sebelumnya"
      :disabled="sibuk || halaman <= 1"
      @click="$emit('ke', halaman - 1)"
    >
      Sebelumnya
    </button>
    Halaman {{ halaman }} dari {{ totalHalaman }} ({{ angka(total) }} item)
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
