<script setup lang="ts">
import { ref } from 'vue'
import { pesanGalat } from '../../../global/api'
import { api } from '../api'
import { useAkunStore } from '../stores/akun'
import { useDrafStore } from '../../episode/stores/draf'
import HapusAkun from './HapusAkun.vue'

const akun = useAkunStore()
const draf = useDrafStore()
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

// Pindah halaman sesudahnya diurus global/app.vue.
async function keluar() {
  mengirim.value = true
  galat.value = ''
  await akun.keluar().catch((e: unknown) => (galat.value = pesanGalat(e)))
  mengirim.value = false
}
</script>

<template>
  <section class="bagian" aria-labelledby="judul-akun">
    <h2 id="judul-akun">Akun</h2>
    <div class="isian">
      <template v-if="akun.pengguna">
        <label class="bidang">
          Nama
          <input :value="akun.pengguna.nama" name="nama_akun" readonly />
        </label>
        <label class="bidang">
          Email
          <input :value="akun.pengguna.email" type="email" name="email_akun" readonly />
        </label>
      </template>
      <p v-if="draf.belumDisimpan" role="note">
        Ada ubahan draf atau transkrip yang belum disimpan; akan hilang bila Anda keluar.
      </p>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <div>
        <button type="button" class="btn" data-aksi="keluar" :disabled="mengirim" @click="keluar">
          Keluar
        </button>
      </div>
    </div>
  </section>

  <section class="bagian" aria-labelledby="judul-sandi">
    <h2 id="judul-sandi">Ganti sandi</h2>
    <form class="isian" data-form="sandi" @input="galatSandi = ''" @submit.prevent="gantiSandi">
      <p>Sesi di perangkat lain akan berakhir; sesi ini tetap masuk.</p>
      <label class="bidang">
        Sandi sekarang
        <input
          v-model="ganti.lama"
          type="password"
          name="sandi_lama"
          autocomplete="current-password"
          required
        />
      </label>
      <label class="bidang">
        Sandi baru (minimal 10 karakter)
        <input
          v-model="ganti.baru"
          type="password"
          name="sandi_baru"
          autocomplete="new-password"
          minlength="10"
          maxlength="72"
          required
        />
      </label>
      <label class="bidang">
        Ulangi sandi baru
        <input
          v-model="ganti.ulang"
          type="password"
          name="sandi_ulang"
          autocomplete="new-password"
          required
        />
      </label>
      <p v-if="galatSandi" role="alert">{{ galatSandi }}</p>
      <p v-if="terganti" role="status">Sandi sudah diganti.</p>
      <div>
        <button type="submit" class="btn garis" :disabled="mengirim">Ganti sandi</button>
      </div>
    </form>
  </section>

  <section class="bagian" aria-labelledby="judul-hapus">
    <h2 id="judul-hapus">Hapus akun</h2>
    <HapusAkun />
  </section>
</template>

<style scoped>
/* Tombol kirim yang bukan aksi utama halaman. */
.garis:not(:disabled) {
  background: transparent;
  border-color: var(--ink);
  color: var(--ink);
}
</style>
