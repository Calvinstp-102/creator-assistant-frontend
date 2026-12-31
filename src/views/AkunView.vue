<script setup lang="ts">
import { ref } from 'vue'
import { pesanGalat } from '../api/klien'
import { useAkunStore } from '../stores/akun'
import { useDrafStore } from '../stores/draf'

const akun = useAkunStore()
const draf = useDrafStore()
const konfirmasi = ref(false)
const sandi = ref('')
const galat = ref('')
const mengirim = ref(false)

// Pindah halaman sesudahnya diurus App.vue.
async function jalankan(aksi: () => Promise<unknown>) {
  mengirim.value = true
  galat.value = ''
  await aksi().catch((e: unknown) => (galat.value = pesanGalat(e)))
  mengirim.value = false
}

function batal() {
  konfirmasi.value = false
  sandi.value = ''
  galat.value = ''
}
</script>

<template>
  <main>
    <h1>Akun</h1>
    <p v-if="akun.pengguna" class="kartu">{{ akun.pengguna.nama }} ({{ akun.pengguna.email }})</p>
    <p v-if="galat" role="alert">{{ galat }}</p>
    <p v-if="draf.belumDisimpan">
      Ada ubahan draf atau transkrip yang belum disimpan; akan hilang bila Anda keluar.
    </p>
    <button type="button" data-aksi="keluar" :disabled="mengirim" @click="jalankan(akun.keluar)">
      Keluar
    </button>

    <h2>Hapus akun</h2>
    <form v-if="konfirmasi" class="lembar" @submit.prevent="jalankan(() => akun.hapus(sandi))">
      <p>Akun, kanal, dan semua datanya dihapus. Tidak bisa dibatalkan.</p>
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
      <button type="submit" class="bahaya" :disabled="mengirim">Ya, hapus akun saya</button>
      <button type="button" :disabled="mengirim" @click="batal">Batal</button>
    </form>
    <button v-else type="button" class="bahaya" data-aksi="hapus" @click="konfirmasi = true">
      Hapus akun
    </button>
  </main>
</template>

<style scoped>
main {
  max-width: 40rem;
}
form button {
  margin-right: 0.5rem;
}
</style>
