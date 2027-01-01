<script setup lang="ts">
// Widget buatan pengguna: satu angka YouTube apa adanya, sebagai angka besar, batang, atau tabel.
import { computed } from 'vue'
import AsalYoutube from '../../../../global/components/AsalYoutube.vue'
import KeadaanMemuat from '../../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../../global/components/KotakGagal.vue'
import { angka, jamMenit, tanggalData } from '../../../../global/format'
import type { WidgetBuatan } from '../../api'
import { deretHarian, menitDanJam } from '../../useAngkaKanal'
import { pakaiData } from '../../useData'
import { NAMA_ANGKA } from '../../widget'
import GrafikHarian from '../GrafikHarian.vue'

const props = defineProps<{ widget: WidgetBuatan }>()
const { ringkasanRentang, ulangRentang } = pakaiData()

const bagian = computed(() => ringkasanRentang(props.widget.rentang))
const isi = computed(() => bagian.value.isi)
const menit = computed(() => props.widget.angka === 'menit_ditonton')
const besar = computed(() => {
  const nilai = isi.value?.data.agregat?.[props.widget.angka]
  return menit.value ? jamMenit(nilai) : angka(nilai)
})
const deret = computed(() => deretHarian(isi.value?.data))
const bergrafik = computed(
  () => props.widget.bentuk === 'batang' && !!deret.value && isi.value?.meta.kecukupan !== 'kosong',
)
const harian = computed(() => deret.value?.[props.widget.angka] ?? [])
const tulis = (nilai: number | null | undefined) =>
  menit.value && nilai != null ? menitDanJam(nilai) : angka(nilai)
</script>

<template>
  <section
    class="kartu buatan"
    :class="{ angka: widget.bentuk === 'angka', polos: widget.bentuk === 'angka' }"
    :aria-label="widget.judul"
    :aria-busy="bagian.memuat"
  >
    <!-- Grafik membawa judulnya sendiri. -->
    <h2 v-if="!bergrafik">{{ widget.judul }}</h2>
    <KeadaanMemuat v-if="bagian.memuat && !isi">Memuat angka...</KeadaanMemuat>
    <KotakGagal
      v-else-if="!isi"
      judul="Angka gagal dimuat"
      :pesan="bagian.galat"
      aksi="ulang-rentang"
      @ulang="ulangRentang(widget.rentang)"
    />
    <p v-else-if="isi.meta.kecukupan === 'kosong'">Belum ada angka dari YouTube.</p>
    <div v-else class="isi" :class="{ basi: bagian.memuat }">
      <p v-if="widget.bentuk === 'angka'" class="wide nilai" :style="{ '--n': besar.length }">
        {{ besar }}
      </p>
      <GrafikHarian
        v-else-if="bergrafik && deret"
        :judul="widget.judul"
        :tanggal="deret.tanggal"
        :nilai="harian"
        :format="menit ? menitDanJam : undefined"
        :tinggi="180"
      />
      <!-- Bisa difokus agar tabel panjang dapat digulir dengan papan ketik. -->
      <div
        v-else-if="deret"
        class="gulir"
        tabindex="0"
        role="region"
        :aria-label="`Tabel ${widget.judul}`"
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Tanggal</th>
              <th scope="col">{{ NAMA_ANGKA[widget.angka] }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(t, i) in deret.tanggal" :key="t">
              <th scope="row">{{ tanggalData(t, 'short') }}</th>
              <td>{{ tulis(harian[i]) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="kecil">
        {{ NAMA_ANGKA[widget.angka] }}{{ menit && widget.bentuk === 'batang' ? ' (menit)' : '' }},
        {{ widget.rentang }} hari<template v-if="isi.meta.data_sampai"
          >, data sampai tanggal {{ tanggalData(isi.meta.data_sampai) }}</template
        >.
        <template v-if="isi.meta.kecukupan === 'tipis'">
          Data masih tipis, belum mencakup {{ widget.rentang }} hari penuh.
        </template>
        <template v-if="widget.bentuk !== 'angka'">
          Tanda "-": YouTube tidak memberi angka.
        </template>
      </p>
    </div>
    <AsalYoutube />
  </section>
</template>

<style scoped>
.buatan {
  overflow-wrap: anywhere;
}
h2,
p {
  margin: 0;
}
.isi {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gulir {
  max-height: 20rem;
  overflow: auto;
}
table {
  background: transparent;
  border: 0;
}
th,
td {
  padding: 0.35rem 0.4rem;
}
th:first-child {
  padding-left: 0;
}
tbody th {
  font-weight: normal;
}
th:last-child,
td {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
