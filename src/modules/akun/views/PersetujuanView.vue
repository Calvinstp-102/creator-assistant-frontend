<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat } from '../../../global/api'
import CentangSetuju from '../components/CentangSetuju.vue'
import HapusAkun from '../components/HapusAkun.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import PintuMasuk from '../../../global/components/PintuMasuk.vue'
import { VERSI_KETENTUAN } from '../ketentuan'
import { useAkunStore } from '../stores/akun'
import { useDrafStore } from '../../episode/stores/draf'

const akun = useAkunStore()
const draf = useDrafStore()
const router = useRouter()
const setuju = ref(false)
const memuat = ref(true)
const galatMuat = ref('')
const galat = ref('')
const mengirim = ref(false)

// Status persetujuan diperiksa lagi: bisa sudah disetujui di perangkat lain.
async function muat() {
  memuat.value = true
  galatMuat.value = ''
  await akun.segarkan().then(
    () => (akun.pengguna?.perlu_setuju === false ? router.replace('/') : undefined),
    (e: unknown) => (galatMuat.value = pesanGalat(e)),
  )
  memuat.value = false
}

async function kirim() {
  if (!setuju.value || !akun.pengguna) return
  mengirim.value = true
  galat.value = ''
  // Versi teks yang dibaca pengguna, bukan versi dari server.
  await akun.setujui(VERSI_KETENTUAN).then(
    () => router.replace('/'),
    (e: unknown) => (galat.value = pesanGalat(e)),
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

onMounted(muat)
</script>

<template>
  <PintuMasuk>
    <KeadaanMemuat v-if="memuat">Memuat ketentuan...</KeadaanMemuat>
    <KotakGagal
      v-else-if="galatMuat"
      judul="Ketentuan gagal dimuat"
      :pesan="galatMuat"
      @ulang="muat"
    />
    <form class="lembar pintu-isian" data-form="setuju" @submit.prevent="kirim">
      <h1>Persetujuan</h1>
      <p>Sebelum memakai aplikasi, baca dan setujui dulu:</p>
      <ul>
        <li>Aplikasi memakai YouTube API Services dan hanya membaca data kanal Anda.</li>
        <li>
          Fitur AI mengirim pertanyaan, angka, judul, dan bahan draf ke Anthropic. Nama dan email
          akun tidak disertakan.
        </li>
        <li>Email laporan dan pengingat dikirim lewat penyedia email.</li>
        <li>Data tidak dijual dan tidak dipakai untuk iklan.</li>
        <li>Dengan memakai aplikasi, Anda terikat Ketentuan Layanan YouTube.</li>
      </ul>
      <CentangSetuju v-model="setuju" />
      <p v-if="galat" role="alert">{{ galat }}</p>
      <button type="submit" class="btn go" :disabled="mengirim || memuat || !!galatMuat">
        Setuju
      </button>
    </form>

    <section class="tolak" aria-labelledby="judul-tolak">
      <h2 id="judul-tolak">Tidak setuju?</h2>
      <p v-if="draf.belumDisimpan" role="note">
        Ada ubahan draf atau transkrip yang belum disimpan; akan hilang bila Anda keluar.
      </p>
      <div>
        <button type="button" class="btn" data-aksi="keluar" :disabled="mengirim" @click="keluar">
          Keluar
        </button>
      </div>
      <HapusAkun />
    </section>
  </PintuMasuk>
</template>

<style scoped>
form .btn {
  width: 100%;
}
</style>
