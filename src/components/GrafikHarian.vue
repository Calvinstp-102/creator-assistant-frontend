<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { angka, angkaSumbu, tanggalData } from '../format'

const props = defineProps<{
  judul: string
  /** Semua tanggal periode, urut naik. */
  tanggal: string[]
  /** Sejajar dengan `tanggal`; null berarti tidak ada data dan garisnya putus. */
  nilai: (number | null)[]
  format?: (nilai: number) => string
}>()

const TINGGI = 200
const KIRI = 52
const KANAN = 8
const ATAS = 8
const BAWAH = 24

const wadah = ref<HTMLElement>()
const lebar = ref(640)
let pengamat: ResizeObserver | undefined

onMounted(() => {
  if (typeof ResizeObserver === 'undefined' || !wadah.value) return
  pengamat = new ResizeObserver(([isi]) => {
    if (isi && isi.contentRect.width > 0) lebar.value = isi.contentRect.width
  })
  pengamat.observe(wadah.value)
})
onBeforeUnmount(() => pengamat?.disconnect())

const adaAngka = computed(() => props.nilai.some((n) => n !== null))

// Kelipatan 1, 2, atau 5 supaya angka sumbu bulat.
const sumbu = computed(() => {
  const maks = Math.max(1, ...props.nilai.map((n) => n ?? 0))
  const kasar = maks / 4
  const pangkat = 10 ** Math.floor(Math.log10(kasar))
  const langkah = Math.max(1, [1, 2, 5, 10].find((k) => k * pangkat >= kasar)! * pangkat)
  const jumlah = Math.ceil(maks / langkah)
  return {
    puncak: jumlah * langkah,
    garis: Array.from({ length: jumlah + 1 }, (_, i) => i * langkah),
  }
})

const x = (i: number) =>
  KIRI + (i * (lebar.value - KIRI - KANAN)) / Math.max(1, props.tanggal.length - 1)
const y = (n: number) => ATAS + (1 - n / sumbu.value.puncak) * (TINGGI - ATAS - BAWAH)

const potongan = computed(() => {
  const hasil: [number, number][][] = [[]]
  props.nilai.forEach((n, i) => {
    if (n === null) hasil.push([])
    else hasil.at(-1)!.push([x(i), y(n)])
  })
  return hasil.filter((titik) => titik.length > 0)
})

const labelTanggal = computed(() => {
  const akhir = props.tanggal.length - 1
  return [
    { i: 0, jangkar: 'start' },
    { i: Math.round(akhir / 2), jangkar: 'middle' },
    { i: akhir, jangkar: 'end' },
  ]
})

const pendek = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })

const tulis = (n: number | null) => (n === null ? '-' : (props.format ?? angka)(n))

const pilih = ref<number>()
watch(
  () => props.tanggal,
  () => (pilih.value = undefined),
)

const batasi = (i: number) => Math.min(props.tanggal.length - 1, Math.max(0, i))

function arahkan(e: PointerEvent) {
  const kotak = (e.currentTarget as Element).getBoundingClientRect()
  const jarak = (lebar.value - KIRI - KANAN) / Math.max(1, props.tanggal.length - 1)
  pilih.value = batasi(Math.round((e.clientX - kotak.left - KIRI) / jarak))
}

function geser(arah: number) {
  pilih.value = batasi(pilih.value === undefined ? props.tanggal.length - 1 : pilih.value + arah)
}

const bacaan = computed(() =>
  pilih.value === undefined
    ? ''
    : `${tanggalData(props.tanggal[pilih.value]!)}: ${tulis(props.nilai[pilih.value] ?? null)}`,
)
</script>

<template>
  <figure>
    <figcaption>{{ judul }}</figcaption>
    <p v-if="!adaAngka">Tidak ada angka harian dalam periode ini.</p>
    <template v-else>
      <div ref="wadah" class="bidang">
        <svg
          :width="lebar"
          :height="TINGGI"
          tabindex="0"
          role="img"
          :aria-label="`Grafik ${judul}. Panah kiri dan kanan membaca angka per tanggal; tabel tersedia di bawahnya.`"
          @pointermove="arahkan"
          @pointerleave="pilih = undefined"
          @focus="geser(0)"
          @blur="pilih = undefined"
          @keydown.left.prevent="geser(-1)"
          @keydown.right.prevent="geser(1)"
        >
          <g v-for="g in sumbu.garis" :key="g">
            <line
              :class="g === 0 ? 'dasar' : 'kisi'"
              :x1="KIRI"
              :x2="lebar"
              :y1="y(g)"
              :y2="y(g)"
            />
            <text :x="KIRI - 6" :y="y(g) + 4" text-anchor="end">{{ angkaSumbu(g) }}</text>
          </g>
          <text
            v-for="l in labelTanggal"
            :key="l.jangkar"
            :x="x(l.i)"
            :y="TINGGI - 6"
            :text-anchor="l.jangkar"
          >
            {{ pendek(tanggal[l.i]!) }}
          </text>
          <template v-for="(titik, i) in potongan" :key="i">
            <polyline v-if="titik.length > 1" class="seri" :points="titik.join(' ')" />
            <circle v-else class="titik" :cx="titik[0]![0]" :cy="titik[0]![1]" r="4" />
          </template>
          <template v-if="pilih !== undefined">
            <line class="bidik" :x1="x(pilih)" :x2="x(pilih)" :y1="ATAS" :y2="TINGGI - BAWAH" />
            <circle
              v-if="nilai[pilih] != null"
              class="titik"
              :cx="x(pilih)"
              :cy="y(nilai[pilih]!)"
              r="4"
            />
          </template>
        </svg>
      </div>
      <p class="bacaan" aria-live="polite">{{ bacaan }}</p>
      <details>
        <summary>Tabel {{ judul.toLowerCase() }}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Tanggal</th>
              <th scope="col">{{ judul }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(t, i) in tanggal" :key="t">
              <th scope="row">{{ tanggalData(t, 'short') }}</th>
              <td>{{ tulis(nilai[i] ?? null) }}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </template>
  </figure>
</template>

<style scoped>
figure {
  margin: 1.5rem 0;
}
figcaption {
  font-weight: 600;
}
.bidang {
  width: 100%;
  overflow: hidden;
}
svg {
  display: block;
  touch-action: pan-y;
}
text {
  fill: #666666;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.kisi {
  stroke: #e7e7e7;
}
.dasar,
.bidik {
  stroke: #c2c2c2;
}
.seri {
  fill: none;
  stroke: #257de0;
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.titik {
  fill: #257de0;
  stroke: #ffffff;
  stroke-width: 2;
}
.bacaan {
  min-height: 1.5em;
  margin: 0.25rem 0;
}
td {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
th,
td {
  padding: 0.125rem 0.75rem 0.125rem 0;
}
th[scope='row'] {
  font-weight: normal;
  text-align: left;
}
</style>
