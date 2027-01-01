<script setup lang="ts">
// Angka kanal satu periode: grafik harian dan video.
import { PERIODE } from '../../../global/api'
import { desain } from '../../../global/tema'
import BarisKartu from '../components/BarisKartu.vue'
import KabarKanal from '../components/KabarKanal.vue'
import '../components/kartu/kartu.css'
import KepalaKanal from '../components/KepalaKanal.vue'
import PilihKanal from '../components/PilihKanal.vue'
import { ANGKA } from '../susunan'
import { useData } from '../useData'

const { data, dipilih } = useData('angka')
</script>

<template>
  <main class="halaman-data">
    <KepalaKanal :judul="dipilih ? `Kanalmu, ${data.periode} hari` : 'Angka'">
      <PilihKanal />
      <div v-if="dipilih" class="seg" role="group" aria-label="Periode">
        <button
          v-for="p in PERIODE"
          :key="p"
          type="button"
          :data-periode="p"
          :aria-pressed="data.periode === p"
          @click="data.pilihPeriode(p)"
        >
          {{ p }} hari
        </button>
      </div>
    </KepalaKanal>
    <KabarKanal />
    <BarisKartu :susunan="ANGKA[desain]" />
  </main>
</template>
