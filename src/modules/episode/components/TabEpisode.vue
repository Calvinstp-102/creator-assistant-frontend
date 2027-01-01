<script setup lang="ts">
// Bagian menu Episode. Tanpa modul Episode tinggal Kalender, jadi tidak ada yang dipilih.
import { modulAktif } from '../../../global/app'
import TabBagian from '../../../global/components/TabBagian.vue'

defineProps<{ kini: 'episode' | 'ide' | 'kalender' }>()

const TAB = [
  { kunci: 'episode', nama: 'Episode', ke: '/episode' },
  { kunci: 'ide', nama: 'Ide tersimpan', ke: '/ide' },
  { kunci: 'kalender', nama: 'Kalender', ke: '/kalender' },
]
</script>

<template>
  <TabBagian
    v-if="modulAktif('episode')"
    class="tab-episode"
    label="Bagian episode"
    :kini="kini"
    :tab="TAB"
  />
</template>
