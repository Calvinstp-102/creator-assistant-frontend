<script setup lang="ts">
// Kerangka tiap desain. Halaman tetap di tempat yang sama, jadi ganti desain tidak memuatnya ulang
// dan isian yang belum disimpan tidak hilang; hanya kepalanya yang diganti.
import type { Component } from 'vue'
import { desain, type Desain } from '../tema'
import KepalaBilah from './KepalaBilah.vue'
import KepalaKoran from './KepalaKoran.vue'
import KepalaWarung from './KepalaWarung.vue'
import MenuBawah from './MenuBawah.vue'

/** Menu hanya untuk yang sudah masuk dan sudah setuju. */
defineProps<{ bermenu: boolean }>()

const KEPALA: Record<Desain, Component> = {
  sederhana: KepalaBilah,
  pita: KepalaBilah,
  'koran-data': KepalaKoran,
  'warung-pop': KepalaWarung,
}
</script>

<template>
  <div :class="{ berbilah: bermenu, 'berbilah-samping': bermenu && desain === 'warung-pop' }">
    <component :is="KEPALA[desain]" v-if="bermenu" />
    <div class="wadah-halaman"><slot /></div>
  </div>
  <MenuBawah v-if="bermenu" />
</template>

<style scoped>
/* Lebar yang tersedia bagi halaman; dengan bilah samping lebih sempit dari layar. */
.wadah-halaman {
  min-width: 0;
  container: halaman / inline-size;
}
/* Baris kedua mengisi sisa layar, jadi halaman tidak perlu tahu tinggi kepalanya. */
.berbilah {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  min-height: 100vh;
}
@media (min-width: 901px) {
  .berbilah-samping {
    grid-template-columns: 232px minmax(0, 1fr);
    grid-template-rows: none;
  }
}
@media (max-width: 700px) {
  /* Dikurangi ruang dok di bawah body. */
  .berbilah {
    min-height: calc(100vh - 82px);
  }
}
</style>
