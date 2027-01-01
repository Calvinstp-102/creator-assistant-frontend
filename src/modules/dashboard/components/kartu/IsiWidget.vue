<script setup lang="ts">
// Kartu untuk satu jenis widget, dipakai susunan bawaan maupun susunan pengguna.
import type { Component } from 'vue'
import type { JenisBawaan, WidgetBuatan } from '../../api'
import KartuAngka from './KartuAngka.vue'
import KartuBuatan from './KartuBuatan.vue'
import KartuGrafik from './KartuGrafik.vue'
import KartuHariIni from './KartuHariIni.vue'
import KartuPita from './KartuPita.vue'
import KartuTanya from './KartuTanya.vue'
import KartuTarget from './KartuTarget.vue'
import KartuVideo from './KartuVideo.vue'

defineProps<{ widget: WidgetBuatan | { jenis: JenisBawaan } }>()

const KARTU: Record<JenisBawaan, Component> = {
  pv: KartuAngka,
  wt: KartuAngka,
  sd: KartuAngka,
  ts: KartuAngka,
  cpv: KartuGrafik,
  cwt: KartuGrafik,
  subhari: KartuGrafik,
  video: KartuVideo,
  hari: KartuHariIni,
  target: KartuTarget,
  tanya: KartuTanya,
  pita: KartuPita,
}
/** Kartu yang komponennya dipakai untuk lebih dari satu jenis. */
const berjenis = (jenis: JenisBawaan) => [KartuAngka, KartuGrafik].includes(KARTU[jenis] as never)
</script>

<template>
  <KartuBuatan v-if="widget.jenis === 'buatan'" :widget="widget" />
  <component
    :is="KARTU[widget.jenis]"
    v-else
    v-bind="berjenis(widget.jenis) ? { jenis: widget.jenis } : {}"
  />
</template>
