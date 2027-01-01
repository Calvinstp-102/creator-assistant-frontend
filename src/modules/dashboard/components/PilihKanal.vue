<script setup lang="ts">
import { pakaiData } from '../useData'

const { daftar, data, dipilih } = pakaiData()
</script>

<template>
  <label v-if="dipilih && daftar.length > 1">
    Kanal
    <select
      name="kanal"
      :value="dipilih.id"
      @change="data.buka(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="k in daftar" :key="k.id" :value="k.id">
        {{ k.judul ?? 'Kanal tanpa judul' }}
      </option>
    </select>
  </label>
</template>
