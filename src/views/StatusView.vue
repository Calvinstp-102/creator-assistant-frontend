<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useStatusStore } from '../stores/status'

const status = useStatusStore()

const waktu = computed(() =>
  status.keadaan.jenis === 'berhasil'
    ? new Date(status.keadaan.diperiksa).toLocaleString('id-ID')
    : '',
)

onMounted(status.periksa)
</script>

<template>
  <main class="pintu">
    <h1>Creator Assistant</h1>
    <p v-if="status.keadaan.jenis === 'memuat'" role="status">Memeriksa server...</p>
    <p v-else-if="status.keadaan.jenis === 'berhasil'" role="status">
      Server sehat. Diperiksa {{ waktu }}.
    </p>
    <template v-else>
      <p role="alert">{{ status.keadaan.pesan }}</p>
      <button type="button" @click="status.periksa">Coba lagi</button>
    </template>
  </main>
</template>
