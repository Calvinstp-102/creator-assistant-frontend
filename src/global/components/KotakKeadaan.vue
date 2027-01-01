<script setup lang="ts">
// Kotak keadaan yang sama di semua layar: kosong, gagal, memproses.
withDefaults(defineProps<{ judul: string; nada?: 'netral' | 'gagal' | 'proses' }>(), {
  nada: 'netral',
})
</script>

<template>
  <div class="keadaan" :class="nada">
    <h3 class="wide">{{ judul }}</h3>
    <slot />
    <div v-if="$slots.aksi" class="tombol-baris"><slot name="aksi" /></div>
  </div>
</template>

<style scoped>
.keadaan {
  max-width: 34rem;
  margin: 1rem 0;
  padding: 1.2rem 1.4rem;
  background: var(--paper);
  border-top: 10px solid var(--mut);
  border-radius: var(--sudut-kartu);
  box-shadow: var(--bayang);
  overflow-wrap: anywhere;
}
.gagal {
  border-top-color: var(--coral);
}
.proses {
  border-top-color: var(--lime);
}
h3 {
  margin: 0 0 0.5rem;
}
/* Kotak sudah menandai keadaan; garis catatan global di dalamnya jadi ganda. */
.keadaan :slotted([role]) {
  border: 0;
  padding: 0;
}
</style>
