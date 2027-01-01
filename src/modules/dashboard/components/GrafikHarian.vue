<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { angka, angkaSumbu, tanggalData } from '../../../global/format'

const props = defineProps<{
  judul: string
  /** Semua tanggal periode, urut naik. */
  tanggal: string[]
  /** Sejajar dengan `tanggal`; null berarti tidak ada data dan garisnya putus. */
  nilai: (number | null)[]
  /** Angka kedua per tanggal: dibaca dan masuk tabel, tidak digambar. */
  tambahan?: { judul: string; nilai: (number | null)[] }
  format?: (nilai: number) => string
  /** Judul episode yang terbit, per tanggal; batangnya ditegaskan. */
  terbit?: Map<string, string[]>
  /** Tinggi gambar dalam piksel. */
  tinggi: number
  /** Pengganti `tinggi` bila bidangnya sempit (HP). */
  tinggiSempit?: number
}>()

const KIRI = 52
const KANAN = 8
const ATAS = 20
const BAWAH = 24

const wadah = ref<HTMLElement>()
const lebar = ref(640)
let pengamat: ResizeObserver | undefined
const tinggiPakai = computed(() =>
  lebar.value < 600 ? (props.tinggiSempit ?? props.tinggi) : props.tinggi,
)

onMounted(() => {
  if (typeof ResizeObserver === 'undefined' || !wadah.value) return
  pengamat = new ResizeObserver(([isi]) => {
    if (isi && isi.contentRect.width > 0) lebar.value = isi.contentRect.width
  })
  pengamat.observe(wadah.value)
})
onBeforeUnmount(() => pengamat?.disconnect())

const adaAngka = computed(() =>
  [...props.nilai, ...(props.tambahan?.nilai ?? [])].some((n) => n !== null),
)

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

/** Lebar jatah satu hari. */
const jarak = computed(() => (lebar.value - KIRI - KANAN) / Math.max(1, props.tanggal.length))
const x = (i: number) => KIRI + (i + 0.5) * jarak.value
const y = (n: number) => ATAS + (1 - n / sumbu.value.puncak) * (tinggiPakai.value - ATAS - BAWAH)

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
const episode = (t: string) => props.terbit?.get(t)?.join(', ')
/** Nomor hari terbit menurut urutan tanggal, sama dengan daftar di bawah grafik. */
const nomor = computed(
  () => new Map(props.tanggal.filter((t) => props.terbit?.has(t)).map((t, i) => [t, i + 1])),
)

const pilih = ref<number>()
watch(
  () => props.tanggal,
  () => (pilih.value = undefined),
)

const batasi = (i: number) => Math.min(props.tanggal.length - 1, Math.max(0, i))

function arahkan(e: PointerEvent) {
  const kotak = (e.currentTarget as Element).getBoundingClientRect()
  pilih.value = batasi(Math.floor((e.clientX - kotak.left - KIRI) / jarak.value))
}

function geser(arah: number) {
  pilih.value = batasi(pilih.value === undefined ? props.tanggal.length - 1 : pilih.value + arah)
}

const bacaan = computed(() => {
  if (pilih.value === undefined) return ''
  const t = props.tanggal[pilih.value]!
  const judulTerbit = episode(t)
  return [
    `${tanggalData(t)}: ${tulis(props.nilai[pilih.value] ?? null)}`,
    props.tambahan &&
      `${props.tambahan.judul}: ${tulis(props.tambahan.nilai[pilih.value] ?? null)}`,
    judulTerbit && `Terbit: ${judulTerbit}`,
  ]
    .filter(Boolean)
    .join('. ')
})
</script>

<template>
  <figure>
    <figcaption>
      <h2>{{ judul }}</h2>
    </figcaption>
    <p v-if="!adaAngka">Tidak ada angka harian dalam periode ini.</p>
    <template v-else>
      <div ref="wadah" class="bidang">
        <svg
          :width="lebar"
          :height="tinggiPakai"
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
            :y="tinggiPakai - 6"
            :text-anchor="l.jangkar"
          >
            {{ pendek(tanggal[l.i]!) }}
          </text>
          <template v-for="(t, i) in tanggal" :key="t">
            <text
              v-if="nilai[i] == null"
              class="nihil"
              :x="x(i)"
              :y="y(0) - 4"
              text-anchor="middle"
            >
              -
            </text>
            <rect
              v-else
              :class="{ rilis: episode(t), pilih: pilih === i }"
              :x="x(i) - jarak * 0.36"
              :y="y(nilai[i]!)"
              :width="jarak * 0.72"
              :height="y(0) - y(nilai[i]!)"
            />
            <template v-if="nomor.has(t)">
              <line
                class="tanda"
                :x1="x(i) - jarak * 0.36"
                :x2="x(i) + jarak * 0.36"
                :y1="y(0) + 3"
                :y2="y(0) + 3"
              />
              <text class="nomor" :x="x(i)" :y="y(nilai[i] ?? 0) - 5" text-anchor="middle">
                {{ nomor.get(t) }}
              </text>
            </template>
          </template>
          <line
            v-if="pilih !== undefined"
            class="bidik"
            :x1="x(pilih)"
            :x2="x(pilih)"
            :y1="ATAS"
            :y2="y(nilai[pilih] ?? 0)"
          />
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
              <th v-if="tambahan" scope="col">{{ tambahan.judul }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(t, i) in tanggal" :key="t">
              <th scope="row">{{ tanggalData(t, 'short') }}</th>
              <td>{{ tulis(nilai[i] ?? null) }}</td>
              <td v-if="tambahan">{{ tulis(tambahan.nilai[i] ?? null) }}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </template>
  </figure>
</template>

<style scoped>
figure {
  margin: 0;
}
figcaption {
  margin-bottom: 0.75rem;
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
  fill: var(--mut);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.kisi {
  stroke: var(--hair);
}
.dasar {
  stroke: var(--ink);
  stroke-width: 2;
}
.bidik {
  stroke: var(--ink);
  stroke-dasharray: 3 3;
}
rect {
  fill: var(--batang);
  rx: var(--sudut-batang);
}
rect.rilis {
  fill: var(--batang-rilis);
  stroke: var(--batang-rilis-garis);
  stroke-width: 2;
}
rect.pilih {
  fill: var(--batang-pilih);
}
.tanda {
  stroke: var(--batang-tanda);
  stroke-width: 4;
}
.nomor {
  fill: var(--ink);
  font-weight: 600;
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
  padding: 0.125rem 0.75rem;
}
summary {
  cursor: pointer;
  min-height: 2rem;
}
th[scope='row'] {
  font-weight: normal;
  text-align: left;
}
</style>
