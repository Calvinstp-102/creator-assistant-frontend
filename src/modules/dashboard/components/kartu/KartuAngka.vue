<script setup lang="ts">
// Satu angka periode, apa adanya dari YouTube.
import { computed } from 'vue'
import AsalYoutube from '../../../../global/components/AsalYoutube.vue'
import { tanggalData } from '../../../../global/format'
import { pakaiData } from '../../useData'

const props = defineProps<{ jenis: 'pv' | 'wt' | 'sd' | 'ts' }>()
const { angkaPeriode, data, ringkasan } = pakaiData()

const utama = computed(() => {
  const a = angkaPeriode.value
  return {
    pv: ['Penayangan', a.penayangan],
    wt: ['Waktu tonton', a.waktuTonton],
    sd: ['Subscriber didapat', a.subDidapat],
    ts: ['Total subscriber', a.subTotal],
  }[props.jenis]
})
</script>

<template>
  <div class="kartu angka" :class="[jenis, { basi: data.ringkasan.memuat }]">
    <dl>
      <div>
        <dt>{{ utama[0] }}</dt>
        <dd class="wide nilai" :style="{ '--n': utama[1]!.length }">{{ utama[1] }}</dd>
      </div>
      <div v-if="jenis === 'sd'" class="kedua">
        <dt>Subscriber hilang</dt>
        <dd>{{ angkaPeriode.subHilang }}</dd>
      </div>
    </dl>
    <p v-if="jenis === 'ts' && ringkasan?.data.sub_total">
      Total subscriber diambil {{ tanggalData(ringkasan.data.sub_total.tanggal) }}.
    </p>
    <p v-else-if="jenis !== 'sd' && ringkasan">{{ ringkasan.data.periode }} hari</p>
    <AsalYoutube />
  </div>
</template>

<style scoped>
dl,
dd,
p {
  margin: 0;
}
dt {
  font-family: var(--lebar);
  font-stretch: var(--regang);
  font-size: var(--judul-kartu);
  font-weight: var(--tebal-judul);
  line-height: 1.3;
}
/* Mengalir sebagai satu kalimat; spasi tak terputus menahan angka di samping katanya. */
.kedua dt,
.kedua dd {
  display: inline;
}
.kedua,
.kedua dt,
p {
  color: var(--mut);
  font: 400 1em/1.45 var(--huruf);
}
.kedua dt::after {
  content: ':\a0';
}
</style>
