<script setup lang="ts">
// Kalender bulan: ringkasan per tanggal. Memilih tanggal menampilkan minggunya.
import { computed } from 'vue'
import { type Momen } from '../api'
import { akhirBulan, seninDari, tambahHari, type Acara } from '../../../global/jadwal'

const props = defineProps<{
  /** YYYY-MM. */
  bulan: string
  hariIni: string
  acara: Map<string, Acara[]>
  momen: Momen[]
}>()

const emit = defineEmits<{
  /** `keMinggu` true bila pengguna memilih tanggal, jadi fokus pindah ke tampilan minggu. */
  pindah: [senin: string, keMinggu: boolean]
}>()

const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

const utc = (iso: string, opsi: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('id-ID', { ...opsi, timeZone: 'UTC' })

const judul = computed(() => utc(`${props.bulan}-01`, { month: 'long', year: 'numeric' }))
/** Kolom kosong sebelum tanggal 1. */
const geser = computed(() => (new Date(`${props.bulan}-01`).getUTCDay() + 6) % 7)

const sel = computed(() =>
  Array.from({ length: Number(akhirBulan(props.bulan).slice(8)) }, (_, i) => {
    const tanggal = `${props.bulan}-${String(i + 1).padStart(2, '0')}`
    const isi = [
      ...props.momen
        .filter((m) => m.tanggal === tanggal)
        .map((m) => ({
          teks: `${m.nama}${m.perkiraan ? ', perkiraan' : ''}`,
          terbit: false,
        })),
      ...(props.acara.get(tanggal) ?? []).map(({ item, sel }) => ({
        teks: sel.kunci === 'terbit' ? `${sel.nama}: ${item.judul}` : `${sel.nama} ${item.judul}`,
        terbit: sel.kunci === 'terbit',
      })),
    ]
    const nama = utc(tanggal, { day: 'numeric', month: 'long' })
    return {
      tanggal,
      angka: i + 1,
      isi,
      label: isi.length ? `${nama}: ${isi.map((x) => x.teks).join('; ')}` : nama,
    }
  }),
)

const sebelum = () => tambahHari(`${props.bulan}-01`, -1).slice(0, 7)
const sesudah = () => tambahHari(akhirBulan(props.bulan), 1).slice(0, 7)
/** Minggu yang hari Minggunya jatuh di bulan itu. */
const ke = (bulan: string) => emit('pindah', seninDari(`${bulan}-01`), false)
</script>

<template>
  <section id="kalender-bulan" aria-labelledby="judul-bulan">
    <div class="atas">
      <h2 id="judul-bulan">{{ judul }}</h2>
      <div>
        <button
          type="button"
          data-aksi="bulan-mundur"
          aria-label="Bulan sebelumnya"
          @click="ke(sebelum())"
        >
          <span aria-hidden="true">‹</span>
        </button>
        <button
          type="button"
          data-aksi="bulan-maju"
          aria-label="Bulan berikutnya"
          @click="ke(sesudah())"
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>
    </div>
    <div class="kisi">
      <div v-for="h in HARI" :key="h" class="mono nama" aria-hidden="true">{{ h }}</div>
      <div v-for="i in geser" :key="`kosong-${i}`"></div>
      <button
        v-for="s in sel"
        :key="s.tanggal"
        type="button"
        class="sel"
        :class="{ kini: s.tanggal === hariIni }"
        :data-bulan-tanggal="s.tanggal"
        :aria-label="s.label"
        :aria-current="s.tanggal === hariIni ? 'date' : undefined"
        @click="emit('pindah', seninDari(s.tanggal), true)"
      >
        <span class="wide">{{ s.angka }}</span>
        <span class="teks">
          <span v-for="(x, i) in s.isi" :key="i" :class="{ terbit: x.terbit }">{{ x.teks }}</span>
        </span>
        <span class="titik" aria-hidden="true">
          <i v-for="(x, i) in s.isi" :key="i"></i>
        </span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.atas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
h2 {
  font-size: 19px;
}
.atas button {
  width: 44px;
  padding: 0;
  border: 0;
  font-size: 1.6rem;
}
.kisi {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}
.nama {
  padding: 4px;
  font-size: 12px;
  color: var(--mut);
}
.sel {
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: 4px;
  min-width: 0;
  min-height: 96px;
  padding: 4px;
  border: 0;
  border-top: 2px solid var(--ink);
  border-radius: 0;
  font-weight: 400;
  text-align: left;
}
.sel.kini {
  border-top: 4px solid var(--lime);
}
.sel > .wide {
  font-size: 16px;
}
.teks {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.teks span {
  padding: 2px 4px;
  background: var(--soft);
  font-size: 11px;
  line-height: 1.25;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.teks .terbit {
  background: var(--ink);
  color: var(--bg);
}
.titik {
  display: none;
  flex-wrap: wrap;
  gap: 2px;
}
.titik i {
  width: 6px;
  height: 6px;
  background: var(--ink);
}

@media (max-width: 700px) {
  .sel {
    min-height: 52px;
  }
  .teks {
    display: none;
  }
  .titik {
    display: flex;
  }
}
</style>
