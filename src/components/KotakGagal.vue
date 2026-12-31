<script setup lang="ts">
// Gagal memuat: sama di semua layar, selalu dengan jalan mencoba lagi.
import KotakKeadaan from './KotakKeadaan.vue'

defineProps<{ judul: string; pesan: string; aksi?: string }>()
defineEmits<{ ulang: [] }>()
</script>

<template>
  <KotakKeadaan nada="gagal" :judul="judul">
    <p role="alert">{{ pesan }}</p>
    <template #aksi>
      <button type="button" class="btn" :data-aksi="aksi ?? 'ulang'" @click="$emit('ulang')">
        Coba lagi
      </button>
    </template>
  </KotakKeadaan>
</template>
