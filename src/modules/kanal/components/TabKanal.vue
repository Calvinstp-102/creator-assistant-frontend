<script setup lang="ts">
// Bagian menu Data: Angka (halaman Data), Laporan mingguan, dan Sambungan.
import { modulAktif } from '../../../global/app'

defineProps<{ kini: 'angka' | 'laporan' | 'sambungan' }>()

const TAB = (
  [
    ['angka', 'Angka', '/', modulAktif('dashboard')],
    ['laporan', 'Laporan mingguan', '/kanal?tab=laporan', modulAktif('laporan')],
    ['sambungan', 'Sambungan', '/kanal?tab=sambungan', true],
  ] as const
).filter(([, , , aktif]) => aktif)
</script>

<template>
  <nav class="tab-kanal" aria-label="Bagian data">
    <!-- RouterLink menandai aria-current tanpa melihat query, jadi ditandai sendiri. -->
    <RouterLink
      v-for="[kunci, nama, ke] in TAB"
      :key="kunci"
      v-slot="{ href, navigate }"
      :to="ke"
      custom
    >
      <a :href="href" :aria-current="kini === kunci ? 'page' : undefined" @click="navigate">
        {{ nama }}
      </a>
    </RouterLink>
  </nav>
</template>

<style scoped>
.tab-kanal {
  display: inline-flex;
  flex-wrap: wrap;
  max-width: 100%;
  margin-bottom: 1.25rem;
  overflow: hidden;
  border: 2px solid var(--ink);
  border-radius: var(--sudut-tombol);
}
a {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  text-decoration: none;
}
a:focus-visible {
  outline-offset: -5px;
}
a[aria-current] {
  background: var(--ink);
  color: var(--bg);
  font-weight: 600;
}
@media (max-width: 700px) {
  a {
    padding: 0 10px;
  }
}
</style>
