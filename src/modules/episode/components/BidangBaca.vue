<script setup lang="ts">
// Teks baca yang menjadi isian saat diklik. Isian (slot bawaan) tetap ada di DOM.
import { nextTick, useTemplateRef } from 'vue'

defineProps<{ nama: string; terbuka: boolean; berubah: boolean; petunjuk: string }>()
const emit = defineEmits<{ buka: []; tutup: [] }>()

const tombol = useTemplateRef<HTMLButtonElement>('tombol')
const wadah = useTemplateRef<HTMLElement>('wadah')

async function buka() {
  emit('buka')
  await nextTick()
  wadah.value?.querySelector<HTMLElement>('input, textarea')?.focus()
}

async function tutup() {
  emit('tutup')
  await nextTick()
  tombol.value?.focus()
}
</script>

<template>
  <div class="bidang" :class="{ berubah }">
    <p v-show="!terbuka" class="nama" aria-hidden="true">{{ nama }}</p>
    <button
      v-show="!terbuka"
      ref="tombol"
      type="button"
      class="baca"
      data-aksi="baca"
      :aria-describedby="petunjuk"
      @click="buka"
    >
      <span class="sr">Ubah {{ nama }}: </span>
      <slot name="baca" />
    </button>
    <div v-show="terbuka" ref="wadah" @keydown.esc.stop="tutup">
      <slot />
    </div>
    <small v-if="berubah" class="tanda">Belum disimpan</small>
  </div>
</template>

<style scoped>
.bidang.berubah {
  border-left: 5px solid var(--lime);
  padding-left: 0.5rem;
}
.nama {
  margin: 0;
  font: 600 1rem/1.2 var(--huruf);
}
.baca {
  display: block;
  width: 100%;
  margin: 0.15rem 0 0.25rem;
  padding: 0.3rem 0;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--sudut-kecil);
  text-align: left;
  font-weight: normal;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  cursor: text;
}
.baca:hover:not(:disabled) {
  border-color: var(--hair);
}
.tanda {
  display: block;
  font-weight: 600;
}
</style>
