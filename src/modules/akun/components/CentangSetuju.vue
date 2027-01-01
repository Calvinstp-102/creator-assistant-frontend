<script setup lang="ts">
// Tautan dibuka di tab baru: isian tidak hilang, dan teksnya versi terbaru dari server.
const setuju = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="centang">
    <input v-model="setuju" type="checkbox" name="setuju" required />
    <span>
      Saya sudah membaca dan menyetujui
      <a href="/privasi" target="_blank" rel="noopener">Kebijakan privasi</a> dan
      <a href="/ketentuan" target="_blank" rel="noopener">Ketentuan</a>.
    </span>
  </label>
</template>

<style scoped>
.centang {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 8px;
  min-height: 44px;
  margin-bottom: 0.8rem;
}
input {
  margin-top: 2px;
}
</style>
