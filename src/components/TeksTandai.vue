<script setup lang="ts">
import { computed } from 'vue'
import { potongAngka } from './teksDraf'

const props = defineProps<{ teks: string; angka: string[] }>()
const potongan = computed(() => potongAngka(props.teks, props.angka))
</script>

<template>
  <template v-for="(p, i) in potongan" :key="i"
    ><mark v-if="p.cek">{{ p.teks }}</mark
    ><template v-else>{{ p.teks }}</template></template
  >
</template>

<style scoped>
mark {
  background: var(--coral);
  color: var(--di-terang);
  padding: 0 4px;
}
</style>
