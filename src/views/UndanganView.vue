<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pesanGalat } from '../api/klien'
import { useAkunStore } from '../stores/akun'

const akun = useAkunStore()
const router = useRouter()
// Token di bagian # tidak ikut terkirim ke server, jadi tidak masuk log.
const token = useRoute().hash.slice(1)
const nama = ref('')
const sandi = ref('')
const galat = ref('')
const mengirim = ref(false)

async function kirim() {
  mengirim.value = true
  galat.value = ''
  await akun.terimaUndangan(token, nama.value, sandi.value).then(
    () => router.replace('/dashboard'),
    (e: unknown) => (galat.value = pesanGalat(e)),
  )
  mengirim.value = false
}
</script>

<template>
  <main class="pintu">
    <p class="merek-pintu">Creator Assistant</p>
    <h1>Terima undangan</h1>
    <p v-if="!token" role="alert">
      Tautan undangan tidak lengkap. Buka lagi tautan yang Anda terima.
    </p>
    <template v-else>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <form class="lembar" @submit.prevent="kirim">
        <p>
          <label
            >Nama <input v-model="nama" name="nama" autocomplete="name" maxlength="100" required
          /></label>
        </p>
        <p>
          <label
            >Sandi (minimal 10 karakter)
            <input
              v-model="sandi"
              type="password"
              name="sandi"
              autocomplete="new-password"
              minlength="10"
              maxlength="72"
              required
          /></label>
        </p>
        <button type="submit" :disabled="mengirim">Buat akun</button>
      </form>
    </template>
  </main>
</template>
