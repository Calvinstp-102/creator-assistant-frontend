<script setup lang="ts">
// Laporan mingguan dan Sambungan; isinya ada di komponen masing-masing. Angka ada di halaman Data.
import LaporanMingguan from '../../laporan/components/LaporanMingguan.vue'
import SambunganKanal from '../components/SambunganKanal.vue'
import TabKanal from '../components/TabKanal.vue'
import { useKanal } from '../useKanal'

const { tab } = useKanal()
</script>

<template>
  <main>
    <div class="kepala">
      <div v-if="tab === 'laporan'">
        <h1>Laporan mingguan</h1>
        <p class="redup">
          Dikirim juga lewat email bila diaktifkan di
          <RouterLink to="/pengaturan">Pengaturan</RouterLink>.
        </p>
      </div>
      <div v-else>
        <h1>Sambungan kanal</h1>
        <p class="redup">Semua keadaan sambungan YouTube.</p>
      </div>
    </div>
    <TabKanal :kini="tab" />
    <LaporanMingguan v-if="tab === 'laporan'" />
    <SambunganKanal v-else />
  </main>
</template>

<style scoped>
@media (min-width: 1101px) {
  main {
    padding: 40px 56px;
  }
}
.redup {
  color: var(--mut);
}
</style>
