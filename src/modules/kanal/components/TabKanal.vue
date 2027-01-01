<script setup lang="ts">
// Bagian menu Data: Angka (halaman Data), Laporan mingguan, dan Sambungan.
import { modulAktif } from '../../../global/app'
import TabBagian from '../../../global/components/TabBagian.vue'

defineProps<{ kini: 'angka' | 'laporan' | 'sambungan' }>()

const TAB = [
  { kunci: 'angka', nama: 'Angka', ke: '/', ada: modulAktif('dashboard') },
  {
    kunci: 'laporan',
    nama: 'Laporan mingguan',
    ke: '/kanal?tab=laporan',
    ada: modulAktif('laporan'),
  },
  { kunci: 'sambungan', nama: 'Sambungan', ke: '/kanal?tab=sambungan', ada: true },
].filter((t) => t.ada)
</script>

<template>
  <TabBagian class="tab-kanal" label="Bagian data" :kini="kini" :tab="TAB" />
</template>
