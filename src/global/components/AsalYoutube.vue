<script setup lang="ts">
// Penanda sumber data (kebijakan YouTube III.F.2). Berkas logo resmi dari brand.youtube, tidak diubah.
import logoGelap from '../../assets/merek/yt_logo_fullcolor_white_digital.png'
import logoTerang from '../../assets/merek/yt_logo_fullcolor_almostblack_digital.png'

/** selaluGelap: latarnya gelap di kedua mode. */
defineProps<{ selaluGelap?: boolean }>()
</script>

<template>
  <p class="asal">
    Data dari
    <a href="https://www.youtube.com" target="_blank" rel="noopener">
      <img v-if="selaluGelap" :src="logoGelap" alt="YouTube" />
      <template v-else>
        <img class="hanya-terang" :src="logoTerang" alt="YouTube" />
        <img class="hanya-gelap" :src="logoGelap" alt="YouTube" />
      </template>
    </a>
  </p>
</template>

<style scoped>
.asal {
  display: flex;
  align-items: center;
  margin: 0.25rem 0;
  font-size: 0.86rem;
  color: var(--mut);
}
a:hover {
  opacity: 1;
}
/* Berkas 1705x573 dengan logo setinggi 289 di tengah: logo tampil 20px, sisanya ruang bersih.
   display tidak diatur di sini supaya .hanya-terang/.hanya-gelap tetap berlaku. */
img {
  width: auto;
  height: calc(20px * 573 / 289);
}
</style>
