<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pesanGalat } from '../../../global/api'
import PintuMasuk from '../../../global/components/PintuMasuk.vue'
import { useAkunStore } from '../stores/akun'
import { useDrafStore } from '../../episode/stores/draf'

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
    () => router.push('/'),
    (e: unknown) => (galat.value = pesanGalat(e)),
  )
  mengirim.value = false
}
</script>

<template>
  <PintuMasuk>
    <p v-if="belumMasuk" role="status">Silakan masuk dulu, lalu sambungkan kanal.</p>
    <p v-if="akun.catatan" role="status">{{ akun.catatan }}</p>
    <p v-if="draf.belumDisimpan" role="status">
      Ada ubahan draf atau transkrip yang belum disimpan. Masuk lagi dengan akun yang sama tanpa
      memuat ulang halaman agar tidak hilang.
    </p>
    <form class="lembar pintu-isian" @submit.prevent="kirim">
      <h1>Masuk</h1>
      <label class="bidang">
        Email
        <input
          v-model="email"
          type="email"
          name="email"
          autocomplete="username"
          placeholder="nama@contoh.id"
          required
        />
      </label>
      <label class="bidang">
        Sandi
        <input
          v-model="sandi"
          type="password"
          name="sandi"
          autocomplete="current-password"
          required
        />
      </label>
      <p v-if="galat || akun.galat" role="alert">{{ galat || akun.galat }}</p>
      <button type="submit" class="btn go" :disabled="mengirim">Masuk</button>
      <p class="redup">Pendaftaran tertutup, hanya lewat undangan.</p>
    </form>
  </PintuMasuk>
</template>

<style scoped>
.redup {
  color: var(--mut);
}
.btn {
  width: 100%;
}
</style>
