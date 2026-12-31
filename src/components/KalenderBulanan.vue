<script setup lang="ts">
import { computed } from 'vue'
import type { KalenderItem, Momen, Target } from '../api/klien'
import { angka, NAMA_STATUS, tanggalData } from '../format'

const props = defineProps<{
  /** YYYY-MM */
  bulan: string
  /** YYYY-MM-DD di zona pengguna. */
  hariIni: string
  items: KalenderItem[]
  momen: Momen[]
  target: Target | null
  memuat: boolean
  galat: string
  kosong: boolean
  terpotong: boolean
}>()

const emit = defineEmits<{
  pindah: [bulan: string]
  tambah: [tanggal: string]
  ubah: [item: KalenderItem]
  ulang: []
}>()

const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

// Date selalu dibuat dari angka tahun, bulan, hari (waktu lokal) dan dibaca lokal juga,
// jadi tanggal tidak bisa bergeser karena zona.
const angkaBulan = computed(() => props.bulan.split('-').map(Number) as [number, number])
const dua = (n: number) => String(n).padStart(2, '0')

const judul = computed(() => {
  const [tahun, bulan] = angkaBulan.value
  return new Date(tahun, bulan - 1, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  })
})

const hari = computed(() => {
  const [tahun, bulan] = angkaBulan.value
  return Array.from({ length: new Date(tahun, bulan, 0).getDate() }, (_, i) => {
    const tanggal = `${props.bulan}-${dua(i + 1)}`
    const waktu = new Date(tahun, bulan - 1, i + 1)
    return {
      tanggal,
      angka: i + 1,
      /** 1 = Senin. */
      kolom: ((waktu.getDay() + 6) % 7) + 1,
      label: waktu.toLocaleDateString('id-ID', { dateStyle: 'full' }),
      items: props.items.filter((item) => (item.terbit_pada ?? item.jadwal_pada) === tanggal),
      momen: props.momen.filter((m) => m.tanggal === tanggal),
    }
  })
})

function geser(langkah: number) {
  const [tahun, bulan] = angkaBulan.value
  const tujuan = new Date(tahun, bulan - 1 + langkah, 1)
  emit('pindah', `${tujuan.getFullYear()}-${dua(tujuan.getMonth() + 1)}`)
}
</script>

<template>
  <section aria-labelledby="judul-bulan" :aria-busy="memuat">
    <h2 id="judul-bulan" aria-live="polite">{{ judul }}</h2>
    <div class="pindah">
      <button type="button" data-aksi="bulan-lalu" @click="geser(-1)">Bulan sebelumnya</button>
      <button
        type="button"
        data-aksi="bulan-ini"
        :disabled="bulan === hariIni.slice(0, 7)"
        @click="emit('pindah', hariIni.slice(0, 7))"
      >
        Bulan ini
      </button>
      <button type="button" data-aksi="bulan-depan" @click="geser(1)">Bulan berikutnya</button>
    </div>

    <p v-if="memuat" role="status">Memuat bulan...</p>
    <template v-if="galat">
      <p role="alert">{{ galat }}</p>
      <button type="button" data-aksi="ulang-bulan" @click="emit('ulang')">Coba lagi</button>
    </template>

    <template v-else>
      <p v-if="target" data-bagian="target">
        {{ angka(target.terbit) }} dari {{ angka(target.jumlah) }} episode
        {{ target.periode === 'minggu' ? 'minggu' : 'bulan' }} ini (s.d.
        {{ tanggalData(target.sampai) }})
      </p>
      <p v-if="kosong">Tidak ada episode di bulan ini.</p>
      <p v-if="terpotong" role="status">
        Terlalu banyak episode di bulan ini, hanya 200 pertama yang ditampilkan. Tanggal di akhir
        bulan bisa tampak kosong.
      </p>
      <p>Pilih tanggal untuk menambah episode, atau pilih episode untuk mengubahnya.</p>

      <div class="nama-hari" aria-hidden="true">
        <span v-for="h in HARI" :key="h">{{ h }}</span>
      </div>
      <ol>
        <li
          v-for="h in hari"
          :key="h.tanggal"
          :data-tanggal="h.tanggal"
          :class="{ 'hari-ini': h.tanggal === hariIni }"
          :style="h.angka === 1 ? { gridColumnStart: h.kolom } : undefined"
        >
          <button
            type="button"
            class="tanggal"
            data-aksi="tanggal"
            :aria-label="`Tambah episode pada ${h.label}${h.tanggal === hariIni ? ' (hari ini)' : ''}`"
            :aria-current="h.tanggal === hariIni ? 'date' : undefined"
            @click="emit('tambah', h.tanggal)"
          >
            <span class="angka">{{ h.angka }}</span>
            <span class="nama">{{ HARI[h.kolom - 1] }}</span>
            <span v-if="h.tanggal === hariIni">Hari ini</span>
          </button>
          <p v-for="m in h.momen" :key="m.nama" class="momen">
            {{ m.nama }}<template v-if="m.perkiraan"> (perkiraan)</template>
          </p>
          <ul v-if="h.items.length">
            <li v-for="item in h.items" :key="item.id">
              <button type="button" data-aksi="item" @click="emit('ubah', item)">
                {{ item.judul }}
                <small>{{ NAMA_STATUS[item.status] }}</small>
              </button>
            </li>
          </ul>
        </li>
      </ol>
    </template>
  </section>
</template>

<style scoped>
.pindah {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
ol,
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
ol > li {
  border-bottom: 1px solid #e7e7e7;
  padding: 0.25rem;
  overflow-wrap: anywhere;
}
.hari-ini {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}
button.tanggal {
  display: flex;
  gap: 0.5rem;
}
ul button {
  width: 100%;
  margin-top: 0.25rem;
  text-align: left;
  overflow-wrap: anywhere;
}
small {
  display: block;
}
.momen {
  margin: 0.25rem 0 0;
  font-size: 0.875rem;
  font-style: italic;
}
.nama-hari {
  display: none;
}
@media (min-width: 40rem) {
  .nama-hari,
  ol {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }
  .nama-hari {
    text-align: center;
    font-weight: 600;
  }
  ol > li {
    min-height: 5rem;
    border: 1px solid #e7e7e7;
  }
  .nama {
    display: none;
  }
}
</style>
