<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pesanGalat } from '../../../global/api'
import CentangSetuju from '../components/CentangSetuju.vue'
import PintuMasuk from '../../../global/components/PintuMasuk.vue'
import { useAkunStore } from '../stores/akun'

const akun = useAkunStore()
const router = useRouter()
// Token di bagian # tidak ikut terkirim ke server, jadi tidak masuk log.
const token = useRoute().hash.slice(1)
const nama = ref('')
const sandi = ref('')
const setuju = ref(false)
const galat = ref('')
const mengirim = ref(false)

async function kirim() {
  if (!setuju.value) return
  mengirim.value = true
  galat.value = ''
  await akun.terimaUndangan(token, nama.value, sandi.value).then(
    () => router.replace('/'),
    (e: unknown) => (galat.value = pesanGalat(e)),
  )
  mengirim.value = false
}
</script>

<template>
  <PintuMasuk>
    <div v-if="!token" class="putus">
      <h1>Terima undangan</h1>
      <p role="alert">
        <span aria-hidden="true">▲</span> Tautan undangan tidak lengkap. Buka lagi tautan yang Anda
        terima.
      </p>
      <p>Salin ulang seluruh tautan dari emailmu, atau minta undangan baru.</p>
    </div>
    <form v-else class="lembar pintu-isian" @submit.prevent="kirim">
      <h1>Terima undangan</h1>
      <label class="bidang">
        Nama
        <input v-model="nama" name="nama" autocomplete="name" maxlength="100" required />
      </label>
      <label class="bidang">
        Sandi (minimal 10 karakter)
        <input
          v-model="sandi"
          type="password"
          name="sandi"
          autocomplete="new-password"
          minlength="10"
          maxlength="72"
          required
        />
      </label>
      <CentangSetuju v-model="setuju" />
      <p v-if="galat" role="alert">{{ galat }}</p>
      <button type="submit" class="btn go" :disabled="mengirim">Buat akun</button>
    </form>
  </PintuMasuk>
</template>

<style scoped>
.putus {
  padding: 20px;
  background: var(--coral);
  color: var(--di-coral);
}
.putus h1 {
  font-size: 1.15rem;
}
.putus [role='alert'] {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
}
.btn {
  width: 100%;
}
</style>
