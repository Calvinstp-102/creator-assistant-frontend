<script setup lang="ts">
import { ref } from 'vue'
import { api, pesanGalat } from '../api/klien'
import { useAkunStore } from '../stores/akun'
import { useDrafStore } from '../stores/draf'

const akun = useAkunStore()
const draf = useDrafStore()
const konfirmasi = ref(false)
const sandi = ref('')
const galat = ref('')
const mengirim = ref(false)

const sandiKosong = () => ({ lama: '', baru: '', ulang: '' })
const ganti = ref(sandiKosong())
const galatSandi = ref('')
const terganti = ref(false)

async function gantiSandi() {
  const { lama, baru, ulang } = ganti.value
  terganti.value = false
  galatSandi.value = ''
  if (baru !== ulang) galatSandi.value = 'Ulangan sandi baru tidak sama.'
  else if (new TextEncoder().encode(baru).length > 72)
    galatSandi.value = 'Sandi baru terlalu panjang (maksimal 72 byte).'
  if (galatSandi.value) return
  mengirim.value = true
  await api.gantiSandi(lama, baru).then(
    () => {
      ganti.value = sandiKosong()
      terganti.value = true
    },
    (e: unknown) => (galatSandi.value = pesanGalat(e)),
  )
  mengirim.value = false
}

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

    <h2>Ganti sandi</h2>
    <form class="lembar" data-form="sandi" @submit.prevent="gantiSandi">
      <p>Sesi di perangkat lain akan berakhir; sesi ini tetap masuk.</p>
      <p v-if="galatSandi" role="alert">{{ galatSandi }}</p>
      <p v-if="terganti" role="status">Sandi sudah diganti.</p>
      <label
        >Sandi sekarang
        <input
          v-model="ganti.lama"
          type="password"
          name="sandi_lama"
          autocomplete="current-password"
          required
      /></label>
      <label
        >Sandi baru (minimal 10 karakter)
        <input
          v-model="ganti.baru"
          type="password"
          name="sandi_baru"
          autocomplete="new-password"
          minlength="10"
          maxlength="72"
          required
      /></label>
      <label
        >Ulangi sandi baru
        <input
          v-model="ganti.ulang"
          type="password"
          name="sandi_ulang"
          autocomplete="new-password"
          required
      /></label>
      <button type="submit" :disabled="mengirim">Ganti sandi</button>
    </form>

    <h2>Hapus akun</h2>
    <form
      v-if="konfirmasi"
      class="lembar"
      data-form="hapus-akun"
      @submit.prevent="jalankan(() => akun.hapus(sandi))"
    >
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
