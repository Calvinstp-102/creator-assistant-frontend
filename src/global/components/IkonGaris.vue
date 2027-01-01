<script lang="ts">
// Ikon garis dari desain.
const BENTUK = {
  hari: '<path d="M4 6h16M4 12h10M4 18h13"/>',
  jadwal: '<rect x="3" y="4" width="18" height="17" rx="1"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  ide: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5A6 6 0 1 0 6 8c0 1.3.5 2.5 1.5 3.5.8.8 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',
  kanal: '<path d="M3 3v18h18M8 17v-5M13 17V8M18 17v-8"/>',
  tanya: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  lonceng: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>',
  sistem: '<rect x="2" y="3" width="20" height="14" rx="1"/><path d="M8 21h8M12 17v4"/>',
  terang:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
  gelap: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
  atur: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  buka: '<path d="M7 17 17 7M8 7h9v9"/>',
  kirim: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  tambah: '<path d="M12 5v14M5 12h14"/>',
  tutup: '<path d="M18 6 6 18M6 6l12 12"/>',
  geser: '<path d="M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01"/>',
  naik: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  turun: '<path d="M12 5v14M6 13l6 6 6-6"/>',
} as const

export type NamaIkon = keyof typeof BENTUK
export const IKON = Object.keys(BENTUK) as NamaIkon[]
</script>

<script setup lang="ts">
withDefaults(defineProps<{ nama: NamaIkon; ukuran?: number }>(), { ukuran: 22 })
</script>

<template>
  <!-- eslint-disable vue/no-v-html -- isinya konstanta di atas, bukan masukan pengguna -->
  <svg
    :width="ukuran"
    :height="ukuran"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    style="flex: none"
    v-html="BENTUK[nama]"
  />
</template>
