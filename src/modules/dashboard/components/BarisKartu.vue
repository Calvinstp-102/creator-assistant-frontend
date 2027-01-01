<script setup lang="ts">
// Kartu menurut susunan bawaan desain. Kartu yang belum bisa tampil tidak meninggalkan lubang.
import { computed } from 'vue'
import type { Kolom } from '../susunan'
import { pakaiData } from '../useData'
import IsiWidget from './kartu/IsiWidget.vue'

const props = defineProps<{ susunan: Kolom[][] }>()
const { tampil } = pakaiData()

/** Kunci dari susunan asli, supaya kartu tidak dipasang ulang saat tetangganya muncul. */
const baris = computed(() =>
  props.susunan
    .map((kolom) => ({
      kunci: kolom.flatMap((k) => k.isi).join('-'),
      kolom: kolom
        .map((k) => ({ ...k, kunci: k.isi.join('-'), isi: k.isi.filter(tampil) }))
        .filter((k) => k.isi.length),
    }))
    .filter((b) => b.kolom.length),
)
</script>

<template>
  <div v-for="b in baris" :key="b.kunci" class="baris-kartu">
    <div v-for="k in b.kolom" :key="k.kunci" class="kolom-kartu" :style="{ '--l': k.lebar }">
      <IsiWidget v-for="n in k.isi" :key="n" :widget="{ jenis: n }" :data-kartu="n" />
    </div>
  </div>
</template>
