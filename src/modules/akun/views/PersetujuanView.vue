<script setup lang="ts">
import CentangSetuju from '../components/CentangSetuju.vue'
import HapusAkun from '../components/HapusAkun.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import PintuMasuk from '../../../global/components/PintuMasuk.vue'
import { usePersetujuan } from '../usePersetujuan'

const { draf, setuju, memuat, galatMuat, galat, mengirim, muat, kirim, keluar } = usePersetujuan()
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
