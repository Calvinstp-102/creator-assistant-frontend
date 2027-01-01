<script setup lang="ts">
// Kepala Beranda dan Angka: judul, keterangan kanal yang dilihat, lalu tombol halaman di slot.
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import { tanggalData } from '../../../global/format'
import { pakaiData } from '../useData'

defineProps<{ judul: string }>()
const { dipilih, ringkasan, waktu } = pakaiData()
</script>

<template>
  <div class="kepala-data">
    <div>
      <h1>{{ judul }}</h1>
      <p v-if="dipilih" class="redup">
        {{ dipilih.judul ?? 'Kanal tanpa judul' }} ·
        <template v-if="ringkasan?.meta.data_sampai">
          {{ ringkasan.data.periode }} hari, data sampai tanggal
          {{ tanggalData(ringkasan.meta.data_sampai) }}.
        </template>
        <template v-else-if="dipilih.data_sampai">
          Data sampai tanggal {{ tanggalData(dipilih.data_sampai) }}.
        </template>
        {{ ' ' }}
        <template v-if="dipilih.direkam_pada">
          Terakhir direkam {{ waktu(dipilih.direkam_pada) }}.
        </template>
        <template v-else>Angka kanal belum pernah direkam.</template>
      </p>
      <AsalYoutube v-if="dipilih" />
    </div>
    <div class="atur"><slot /></div>
  </div>
</template>

<style scoped>
h1,
p {
  margin: 0;
}
.redup {
  color: var(--mut);
}
.kepala-data {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}
.kepala-data > :first-child {
  min-width: 0;
  overflow-wrap: anywhere;
}
.atur {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
</style>
