<script setup lang="ts">
// Yang harus dikerjakan: 15 hari di sekitar hari ini, satu strip per episode.
import { computed } from 'vue'
import type { Target } from '../api/klien'
import { angka, NAMA_STATUS, tanggalData } from '../format'
import { potong, tambahHari, tanggalPendek, type Potong, type Strip } from '../jadwal'
import SelStrip from './SelStrip.vue'

const props = defineProps<{
  awal: string
  jumlah: number
  hariIni: string
  strips: Strip[]
  target: Target | null
  memuat: boolean
  galat: string
  siap: boolean
}>()

defineEmits<{ ulang: [] }>()

const hari = computed(() =>
  Array.from({ length: props.jumlah }, (_, i) => tambahHari(props.awal, i)),
)

const baris = computed(() =>
  props.strips
    .map((s) => ({ s, p: potong(s, props.awal, props.jumlah) }))
    .filter((b): b is { s: Strip; p: Potong } => b.p !== null)
    .sort((a, b) => a.p.mulai - b.p.mulai || a.s.item.id - b.s.item.id),
)

const kolomHariIni = computed(() => hari.value.indexOf(props.hariIni))
</script>

<template>
  <section aria-labelledby="judul-kerja" :aria-busy="memuat">
    <div class="atas">
      <h2 id="judul-kerja">Yang harus dikerjakan</h2>
      <small>{{ tanggalPendek(awal) }} sampai {{ tanggalData(hari[jumlah - 1]!) }}</small>
    </div>

    <p v-if="memuat" role="status">Memuat jadwal...</p>
    <template v-if="galat">
      <p role="alert">{{ galat }}</p>
      <button type="button" data-aksi="ulang-jadwal" @click="$emit('ulang')">Coba lagi</button>
    </template>

    <template v-if="siap">
      <p v-if="!baris.length">
        Tidak ada episode di rentang ini. <RouterLink to="/kalender">Buka kalender</RouterLink>
      </p>
      <div v-else class="hari" :style="{ '--hari': jumlah, '--baris': baris.length }">
        <span
          v-for="(t, i) in hari"
          :key="t"
          class="tgl"
          :class="{ kini: t === hariIni }"
          :style="{ '--d': i }"
          aria-hidden="true"
        >
          {{ Number(t.slice(8)) }}
        </span>
        <div
          v-if="kolomHariIni >= 0"
          class="jalur"
          :style="{ '--d': kolomHariIni }"
          aria-hidden="true"
        ></div>
        <RouterLink
          v-for="(b, i) in baris"
          :key="b.s.item.id"
          :to="{ path: '/kalender', query: { episode: b.s.item.id } }"
          class="strip"
          :class="{ lewat: b.s.lewat }"
          :style="{
            '--s': b.p.mulai,
            '--n': b.p.lebar,
            '--r': i,
            '--kol': b.p.ukuran.map((u) => `minmax(0, ${u}fr)`).join(' '),
          }"
        >
          <SelStrip :judul="b.s.item.judul" :status="NAMA_STATUS[b.s.item.status]" :sel="b.p.sel" />
        </RouterLink>
      </div>
      <p v-if="target" data-bagian="target">
        {{ angka(target.terbit) }} dari {{ angka(target.jumlah) }} episode
        {{ target.periode === 'minggu' ? 'minggu' : 'bulan' }} ini (s.d.
        {{ tanggalData(target.sampai) }})
      </p>
    </template>
  </section>
</template>

<style scoped src="./strip.css"></style>
<style scoped>
.atas {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.25rem 1rem;
}
h2 {
  margin: 0;
}
.hari {
  display: grid;
  grid-template-columns: repeat(var(--hari), minmax(0, 1fr));
  row-gap: 0.6rem;
  margin-top: 0.6rem;
}
.tgl {
  grid-row: 1;
  grid-column: calc(var(--d) + 1);
  font: 0.8rem var(--sempit);
  text-align: center;
  border-left: 1px solid var(--rel);
  padding: 0.1rem 0;
}
.tgl.kini {
  background: var(--kunyit);
  font-weight: 600;
}
.jalur {
  grid-column: calc(var(--d) + 1);
  grid-row: 2 / span var(--baris);
  background: rgb(242 180 65 / 0.25);
  border-inline: 1px dashed var(--bingkai);
}
.strip {
  grid-column: calc(var(--s) + 1) / span var(--n);
  grid-row: calc(var(--r) + 2);
  z-index: 1;
}
@media (max-width: 1000px) {
  .hari {
    display: flex;
    flex-direction: column;
  }
  .tgl,
  .jalur {
    display: none;
  }
}
</style>
