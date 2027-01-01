<script setup lang="ts">
import { reactive } from 'vue'
import DialogBingkai from '../../../global/components/DialogBingkai.vue'
import type { ModulKelola } from '../../../global/modulApi'

const props = defineProps<{ modul?: ModulKelola; galat: string; mengirim: boolean }>()
const emit = defineEmits<{ tutup: []; simpan: [isi: { kode: string; nama: string }] }>()

const form = reactive({ kode: props.modul?.kode ?? '', nama: props.modul?.nama ?? '' })
</script>

<template>
  <DialogBingkai :judul="modul ? 'Ubah nama modul' : 'Tambah modul'" @tutup="emit('tutup')">
    <form data-form="modul" @submit.prevent="emit('simpan', { ...form })">
      <label class="bidang">
        Nama
        <input v-model.trim="form.nama" name="nama" maxlength="60" required data-fokus />
      </label>
      <div v-if="!modul" class="bidang">
        <label for="modul-kode">Kode</label>
        <input
          id="modul-kode"
          v-model.trim="form.kode"
          name="kode"
          maxlength="40"
          pattern="[a-z][a-z0-9_]*"
          required
          autocapitalize="none"
          autocomplete="off"
          aria-describedby="bantuan-kode"
        />
        <small id="bantuan-kode">
          Huruf kecil, angka, dan garis bawah. Harus sama dengan nama folder modulnya, dan tidak
          bisa diubah lagi.
        </small>
      </div>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <div class="aksi-dialog">
        <button type="button" class="btn thin" :disabled="mengirim" @click="emit('tutup')">
          Batal
        </button>
        <button type="submit" class="btn go" :disabled="mengirim">Simpan</button>
      </div>
    </form>
  </DialogBingkai>
</template>

<style scoped>
small {
  font-weight: 400;
}
</style>
