<script setup lang="ts">
// Logo resmi mendatar. Berkasnya sudah memuat ruang kosong; lebar minimumnya 120 px.
import gelap from '../../assets/merek/logo-horizontal_gelap.svg'
import terang from '../../assets/merek/logo-horizontal_terang.svg'

/** selaluGelap: bilahnya gelap di kedua mode, jadi cukup logo untuk latar gelap. */
defineProps<{ selaluGelap?: boolean }>()
</script>

<template>
  <span class="merek">
    <img v-if="selaluGelap" :src="gelap" alt="Creator Assistant" />
    <template v-else>
      <img class="hanya-terang" :src="terang" alt="Creator Assistant" />
      <img class="hanya-gelap" :src="gelap" alt="Creator Assistant" />
    </template>
  </span>
</template>

<style scoped>
.merek {
  flex: none;
}
/* display tidak diatur di sini supaya .hanya-terang/.hanya-gelap tetap berlaku. */
img {
  width: 173px;
  height: auto;
  vertical-align: middle;
}
@media (max-width: 700px) {
  img {
    width: 160px;
  }
}
</style>
