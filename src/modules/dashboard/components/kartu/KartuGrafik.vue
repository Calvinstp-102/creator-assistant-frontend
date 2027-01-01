<script setup lang="ts">
// Grafik per hari: penayangan (utama, beserta hari terbit) atau waktu tonton.
import { computed } from 'vue'
import AsalYoutube from '../../../../global/components/AsalYoutube.vue'
import { tanggalPendek } from '../../../../global/jadwal'
import { desain } from '../../../../global/tema'
import { menitDanJam } from '../../useAngkaKanal'
import { pakaiData } from '../../useData'
import GrafikHarian from '../GrafikHarian.vue'

const props = defineProps<{ jenis: 'cpv' | 'cwt' }>()
const { data, grafik, hariTerbit, daftarTerbit } = pakaiData()

const utama = computed(() => props.jenis === 'cpv')
/** Di Koran data grafik berdampingan dengan kartu yang panjang, jadi lebih tinggi. */
const koran = computed(() => desain.value === 'koran-data')
const tinggi = computed(() => (koran.value ? 340 : utama.value ? 270 : 180))
</script>

<template>
  <section
    v-if="grafik"
    class="kartu grafik"
    :class="[jenis, { basi: data.ringkasan.memuat }]"
    :aria-label="utama ? 'Grafik penayangan' : 'Grafik waktu tonton'"
  >
    <GrafikHarian
      :judul="utama ? 'Penayangan per hari' : 'Waktu tonton per hari (menit)'"
      :tanggal="grafik.tanggal"
      :nilai="utama ? grafik.views : grafik.menit"
      :format="utama ? undefined : menitDanJam"
      :terbit="hariTerbit"
      :tinggi="tinggi"
      :tinggi-sempit="utama ? undefined : 180"
    />
    <template v-if="utama">
      <ol v-if="daftarTerbit.length" class="bendera" aria-label="Hari terbit">
        <li v-for="(r, i) in daftarTerbit" :key="r.tanggal">
          <b>{{ i + 1 }}</b> {{ tanggalPendek(r.tanggal) }}: {{ r.judul }}
        </li>
      </ol>
      <p class="kecil">
        <template v-if="daftarTerbit.length">Batang bernomor: hari ada episode terbit. </template>
        Tanda "-": YouTube tidak memberi angka. Tanggal grafik mengikuti waktu Pasifik.
        <template v-if="(data.terbaru.isi?.data.total_halaman ?? 0) > 1">
          Hanya 25 video terbaru yang ditandai.
        </template>
      </p>
    </template>
    <AsalYoutube :selalu-gelap="utama && desain === 'pita'" />
  </section>
</template>

<style scoped>
p {
  margin: 0;
}
.bendera {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-wrap: anywhere;
}
</style>
