<script setup lang="ts">
// Gambar mini video YouTube, bertaut ke halaman tontonnya. Gambar tidak dipotong atau ditimpa tulisan.
// Halaman yang memakainya wajib menampilkan AsalYoutube.
import { ref } from 'vue'

const props = defineProps<{ thumbnail: string | null; tautan: string; judul: string | null }>()
// Alamat yang gagal dimuat; alamat baru dicoba lagi.
const gagal = ref<string | null>(null)
</script>

<template>
  <a
    class="gambar-video"
    :href="props.tautan"
    target="_blank"
    rel="noopener"
    :aria-label="`${props.judul ?? 'Video tanpa judul'}, buka di YouTube`"
  >
    <img
      v-if="props.thumbnail && props.thumbnail !== gagal"
      :src="props.thumbnail"
      alt=""
      width="128"
      height="72"
      loading="lazy"
      referrerpolicy="no-referrer"
      @error="gagal = props.thumbnail"
    />
  </a>
</template>

<style scoped>
/* 128x72: di atas batas 120x70 untuk gambar yang memulai pemutaran. */
.gambar-video {
  display: block;
  flex: none;
  width: 128px;
  height: 72px;
  background: var(--hair);
}
.gambar-video:hover {
  opacity: 1;
}
img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
