<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pesanGalat } from '../api/klien'
import { useAkunStore } from '../stores/akun'
import { useDrafStore } from '../stores/draf'

const akun = useAkunStore()
const draf = useDrafStore()
const router = useRouter()
const belumMasuk = useRoute().query.hasil === 'belum_masuk'
const email = ref('')
const sandi = ref('')
const galat = ref('')
const mengirim = ref(false)

async function kirim() {
  mengirim.value = true
  galat.value = ''
  await akun.masuk(email.value, sandi.value).then(
    () => router.push('/dashboard'),
    (e: unknown) => (galat.value = pesanGalat(e)),
  )
  mengirim.value = false
}
</script>

<template>
  <main class="pintu">
    <p class="merek-pintu">Creator Assistant</p>
    <h1>Masuk</h1>
    <p v-if="belumMasuk" role="status">Silakan masuk dulu, lalu sambungkan kanal.</p>
    <p v-if="akun.catatan" role="status">{{ akun.catatan }}</p>
    <p v-if="galat || akun.galat" role="alert">{{ galat || akun.galat }}</p>
    <p v-if="draf.belumDisimpan" role="status">
      Ada ubahan draf atau transkrip yang belum disimpan. Masuk lagi dengan akun yang sama tanpa
      memuat ulang halaman agar tidak hilang.
    </p>
    <form class="lembar" @submit.prevent="kirim">
      <p>
        <label
          >Email <input v-model="email" type="email" name="email" autocomplete="username" required
        /></label>
      </p>
      <p>
        <label
          >Sandi
          <input
            v-model="sandi"
            type="password"
            name="sandi"
            autocomplete="current-password"
            required
        /></label>
      </p>
      <button type="submit" :disabled="mengirim">Masuk</button>
    </form>
  </main>
</template>
