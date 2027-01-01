<script setup lang="ts">
import { pakaiData } from '../../useData'

const { tanya, kirimTanya } = pakaiData()
</script>

<template>
  <section class="kartu tanya" aria-labelledby="judul-tanya">
    <h2 id="judul-tanya">Tanya soal kanalmu</h2>
    <form @submit.prevent="kirimTanya">
      <div class="bidang">
        <label for="tanya">Pertanyaan</label>
        <input
          id="tanya"
          v-model="tanya"
          maxlength="1000"
          placeholder="Tulis pertanyaan"
          autocomplete="off"
        />
      </div>
      <button type="submit" class="btn">Kirim</button>
    </form>
  </section>
</template>

<style scoped>
h2 {
  margin: 0;
}
</style>
