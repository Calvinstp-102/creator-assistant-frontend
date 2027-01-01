<script setup lang="ts">
import { computed, onMounted } from 'vue'
import KeadaanMemuat from '../components/KeadaanMemuat.vue'
import KotakGagal from '../components/KotakGagal.vue'
import KotakKeadaan from '../components/KotakKeadaan.vue'
import PintuMasuk from '../components/PintuMasuk.vue'
import { useStatusStore } from '../stores/status'

const status = useStatusStore()

const waktu = computed(() =>
  status.keadaan.jenis === 'berhasil'
    ? new Date(status.keadaan.diperiksa).toLocaleString('id-ID')
    : '',
)

onMounted(status.periksa)
</script>

<template>
  <PintuMasuk>
    <h1>Status server</h1>
    <KeadaanMemuat v-if="status.keadaan.jenis === 'memuat'">Memeriksa server...</KeadaanMemuat>
    <KotakKeadaan v-else-if="status.keadaan.jenis === 'berhasil'" nada="proses" judul="Normal">
      <p role="status">Server sehat. Diperiksa {{ waktu }}.</p>
    </KotakKeadaan>
    <KotakGagal
      v-else
      judul="Server bermasalah"
      :pesan="status.keadaan.pesan"
      @ulang="status.periksa"
    />
  </PintuMasuk>
</template>
