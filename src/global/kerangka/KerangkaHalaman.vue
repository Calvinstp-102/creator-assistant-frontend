<script setup lang="ts">
// Kerangka tiap desain. Halaman tetap di tempat yang sama, jadi ganti desain tidak memuatnya ulang
// dan isian yang belum disimpan tidak hilang; hanya kepalanya yang diganti.
import type { Component } from 'vue'
import IkonGaris from '../components/IkonGaris.vue'
import { desain, type Desain } from '../tema'
import KepalaBilah from './KepalaBilah.vue'
import KepalaKoran from './KepalaKoran.vue'
import KepalaWarung from './KepalaWarung.vue'
import { useMenu } from './useMenu'

/** Menu hanya untuk yang sudah masuk dan sudah setuju. */
defineProps<{ bermenu: boolean }>()

const KEPALA: Record<Desain, Component> = {
  sederhana: KepalaBilah,
  pita: KepalaBilah,
  'koran-data': KepalaKoran,
  'warung-pop': KepalaWarung,
}
const { menu } = useMenu()
</script>

<template>
  <div :class="{ berbilah: bermenu, 'berbilah-samping': bermenu && desain === 'warung-pop' }">
    <component :is="KEPALA[desain]" v-if="bermenu" />
    <div class="wadah-halaman"><slot /></div>
  </div>
  <nav v-if="bermenu" class="dok" aria-label="Utama, bawah">
    <RouterLink
      v-for="m in menu"
      :key="m.ke"
      :to="m.ke"
      :aria-current="m.kini ? 'page' : undefined"
    >
      <IkonGaris :nama="m.ikon" />{{ m.nama }}
    </RouterLink>
  </nav>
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
.dok {
  display: none;
}
@media (max-width: 700px) {
  /* Dikurangi ruang dok di bawah body. */
  .berbilah {
    min-height: calc(100vh - 82px);
  }
  .dok {
    position: fixed;
    inset: auto 0 0;
    z-index: 9;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    border-top: 2px solid var(--ink);
    background: var(--paper);
  }
  .dok a {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 62px;
    font-size: 12px;
    text-decoration: none;
  }
  .dok a[aria-current] {
    box-shadow: inset 0 3px 0 var(--ink);
    font-weight: 800;
  }
  :root[data-desain='warung-pop'] .dok a[aria-current] {
    background: var(--lime);
    box-shadow: none;
    color: var(--di-terang);
  }
}
</style>
