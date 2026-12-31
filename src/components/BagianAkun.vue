<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import { api, pesanGalat } from '../api/klien'
import { useAkunStore } from '../stores/akun'
import { useDrafStore } from '../stores/draf'

const akun = useAkunStore()
const draf = useDrafStore()
const konfirmasi = ref(false)
const sandi = ref('')
const galat = ref('')
const galatHapus = ref('')
const mengirim = ref(false)
const isianHapus = useTemplateRef<HTMLInputElement>('isian-hapus')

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
async function jalankan(aksi: () => Promise<unknown>, tujuanGalat: typeof galat) {
  mengirim.value = true
  tujuanGalat.value = ''
  await aksi().catch((e: unknown) => (tujuanGalat.value = pesanGalat(e)))
  mengirim.value = false
}

const keluar = () => jalankan(akun.keluar, galat)
const hapus = () => jalankan(() => akun.hapus(sandi.value), galatHapus)

async function tanyaHapus() {
  konfirmasi.value = true
  await nextTick()
  isianHapus.value?.focus()
}

function batal() {
  konfirmasi.value = false
  sandi.value = ''
  galatHapus.value = ''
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
    <div class="isian">
      <p>Akun, kanal, dan semua datanya dihapus permanen. Tidak bisa dibatalkan.</p>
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
        <p v-if="galatHapus" role="alert">{{ galatHapus }}</p>
        <div class="tombol-baris">
          <button type="submit" class="btn bahaya" :disabled="mengirim">Ya, hapus akun saya</button>
          <button type="button" class="btn thin" :disabled="mengirim" @click="batal">Batal</button>
        </div>
      </form>
      <div v-else>
        <button type="button" class="btn bahaya" data-aksi="hapus" @click="tanyaHapus">
          Hapus akun saya
        </button>
      </div>
    </div>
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
