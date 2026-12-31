<script setup lang="ts">
import DialogBingkai from './DialogBingkai.vue'

defineProps<{ judul: string; galat?: string; mengirim: boolean }>()
defineEmits<{ batal: []; hapus: [] }>()
</script>

<template>
  <DialogBingkai judul="Hapus episode?" nada="bahaya" @tutup="mengirim || $emit('batal')">
    <p>
      "{{ judul }}" akan dihapus beserta persiapan, kerangka, paket terbit, dan pengingatnya. Tidak
      bisa dibatalkan.
    </p>
    <p v-if="galat" role="alert">{{ galat }}</p>
    <div class="aksi-dialog">
      <button
        type="button"
        class="btn thin"
        data-fokus
        :disabled="mengirim"
        @click="$emit('batal')"
      >
        Batal
      </button>
      <button
        type="button"
        class="btn bahaya"
        data-aksi="ya"
        :disabled="mengirim"
        @click="$emit('hapus')"
      >
        Hapus episode
      </button>
    </div>
  </DialogBingkai>
</template>
