<script setup lang="ts">
// Dipakai di Pengaturan dan di halaman persetujuan.
import { nextTick, ref, useTemplateRef } from 'vue'
import { pesanGalat } from '../../../global/api'
import { useAkunStore } from '../stores/akun'

const akun = useAkunStore()
const konfirmasi = ref(false)
const sandi = ref('')
const galat = ref('')
const mengirim = ref(false)
const isian = useTemplateRef<HTMLInputElement>('isian-hapus')

// Pindah halaman sesudahnya diurus global/app.vue.
async function hapus() {
  mengirim.value = true
  galat.value = ''
  await akun.hapus(sandi.value).catch((e: unknown) => (galat.value = pesanGalat(e)))
  mengirim.value = false
}

async function tanya() {
  konfirmasi.value = true
  await nextTick()
  isian.value?.focus()
}

function batal() {
  konfirmasi.value = false
  sandi.value = ''
  galat.value = ''
}
</script>

<template>
  <div class="isian">
    <p>Akun, kanal, dan semua datanya dihapus permanen. Tidak bisa dibatalkan.</p>
    <p>Data di YouTube tidak ikut terhapus.</p>
    <form v-if="konfirmasi" data-form="hapus-akun" @submit.prevent="hapus">
      <label class="bidang">
        Ketik sandi untuk konfirmasi
        <input
          ref="isian-hapus"
          v-model="sandi"
          type="password"
          name="sandi"
          autocomplete="current-password"
          required
        />
      </label>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <div class="tombol-baris">
        <button type="submit" class="btn bahaya" :disabled="mengirim">Ya, hapus akun saya</button>
        <button type="button" class="btn thin" :disabled="mengirim" @click="batal">Batal</button>
      </div>
    </form>
    <div v-else>
      <button type="button" class="btn bahaya" data-aksi="hapus" @click="tanya">
        Hapus akun saya
      </button>
    </div>
  </div>
</template>
