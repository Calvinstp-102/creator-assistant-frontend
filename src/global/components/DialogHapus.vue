<script setup lang="ts">
import DialogBingkai from './DialogBingkai.vue'

// Bawaan untuk episode; benda lain mengisi kepala, tombol, dan slot.
withDefaults(
  defineProps<{
    judul: string
    galat?: string
    mengirim: boolean
    kepala?: string
    tombol?: string
  }>(),
  { galat: '', kepala: 'Hapus episode?', tombol: 'Hapus episode' },
)
defineEmits<{ batal: []; hapus: [] }>()
</script>

<template>
  <DialogBingkai :judul="kepala" nada="bahaya" @tutup="mengirim || $emit('batal')">
    <p>
      <slot>
        "{{ judul }}" akan dihapus beserta persiapan, kerangka, paket terbit, dan pengingatnya.
        Tidak bisa dibatalkan.
      </slot>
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
        {{ tombol }}
      </button>
    </div>
  </DialogBingkai>
</template>
