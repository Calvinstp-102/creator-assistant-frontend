<script setup lang="ts">
// Pita 15 hari beserta episode terjadwal yang belum disiapkan.
import { tanggalPendek } from '../../../../global/jadwal'
import { pakaiData } from '../../useData'
import PitaKerja from '../PitaKerja.vue'

const { HARI_KERJA, adaEpisode, awalKerja, belumSiap, hariIni, jadwal, strips, tujuan } =
  pakaiData()
</script>

<template>
  <div class="kartu rapat">
    <PitaKerja
      :awal="awalKerja"
      :jumlah="HARI_KERJA"
      :hari-ini="hariIni"
      :strips="strips"
      :momen="jadwal.isi?.data.momen ?? []"
    >
      <template v-if="adaEpisode && belumSiap[0]">
        “{{ belumSiap[0].item.judul }}” ({{ tanggalPendek(belumSiap[0].item.jadwal_pada!) }}) belum
        disiapkan ·
        <RouterLink :to="tujuan(belumSiap[0].item.id)" class="siapkan">
          Siapkan persiapan
        </RouterLink>
      </template>
      <template v-if="adaEpisode && belumSiap[0]" #hp>
        <p>
          “{{ belumSiap[0].item.judul }}” ({{ tanggalPendek(belumSiap[0].item.jadwal_pada!) }})
          belum disiapkan.
        </p>
        <RouterLink :to="tujuan(belumSiap[0].item.id)" class="btn siapkan-hp">
          Siapkan persiapan
        </RouterLink>
      </template>
    </PitaKerja>
  </div>
</template>

<style scoped>
:deep(.siapkan) {
  display: inline-block;
  padding: 12px 0;
  color: var(--aksen-pita);
  font-weight: 600;
}
.siapkan-hp {
  width: 100%;
  border-color: var(--tapeink);
}
</style>
