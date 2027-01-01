<script setup lang="ts">
// Target terbit pengguna; dihitung dari jadwal, bukan data YouTube.
import { angka, tanggalData } from '../../../../global/format'
import { pakaiData } from '../../useData'

const { target, jadwalBerikut, tanggalHari } = pakaiData()
</script>

<template>
  <section class="kartu" data-bagian="target" aria-labelledby="judul-target-data">
    <h2 id="judul-target-data">
      Target {{ target?.periode === 'bulan' ? 'bulan' : 'minggu' }} ini
    </h2>
    <template v-if="target">
      <p class="wide nilai">{{ angka(target.terbit) }} dari {{ angka(target.jumlah) }}</p>
      <p>
        <template v-if="jadwalBerikut">
          “{{ jadwalBerikut.judul }}” dijadwalkan {{ tanggalHari(jadwalBerikut.jadwal_pada!) }}.
        </template>
        {{ angka(target.jumlah) }} episode per {{ target.periode }}, sampai
        {{ tanggalData(target.sampai) }}.
      </p>
      <p class="kecil">Dihitung dari jadwalmu, bukan dari YouTube.</p>
    </template>
    <p v-else>Target belum diatur. <RouterLink to="/pengaturan">Atur target</RouterLink></p>
  </section>
</template>

<style scoped>
section.kartu {
  gap: 6px;
  overflow-wrap: anywhere;
}
h2,
p {
  margin: 0;
}
</style>
