<script setup lang="ts">
import { computed } from 'vue'
import type { ItemBulan, KalenderItem, Momen, Target } from '../api/klien'
import { angka, NAMA_STATUS, tanggalData } from '../format'
import { lajur, potong, strip, tambahHari, type Potong, type Strip } from '../jadwal'
import { HARI_PAPAN, HARI_SEBELUM } from '../stores/kalender'
import SelStrip from './SelStrip.vue'

const props = defineProps<{
  /** Tanggal pertama papan. */
  awal: string
  /** YYYY-MM-DD di zona pengguna. */
  hariIni: string
  items: ItemBulan[]
  momen: Momen[]
  target: Target | null
  memuat: boolean
  galat: string
  /** ID episode yang detailnya sedang terbuka. */
  terbuka: number | null
  terpotong: boolean
}>()

const emit = defineEmits<{
  pindah: [awal: string]
  tambah: [tanggal: string]
  ubah: [item: KalenderItem]
  ulang: []
}>()

const baku = computed(() => tambahHari(props.hariIni, -HARI_SEBELUM))

const utc = (iso: string, opsi: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('id-ID', { ...opsi, timeZone: 'UTC' })

const judul = computed(() => {
  const akhir = tambahHari(props.awal, HARI_PAPAN - 1)
  return `${utc(props.awal, { day: 'numeric', month: 'long' })} sampai ${tanggalData(akhir)}`
})

const hari = computed(() =>
  Array.from({ length: HARI_PAPAN }, (_, i) => {
    const tanggal = tambahHari(props.awal, i)
    return {
      tanggal,
      singkat: utc(tanggal, { weekday: 'short' }),
      angka: Number(tanggal.slice(8)),
      label: utc(tanggal, { dateStyle: 'full' }),
      momen: props.momen.filter((m) => m.tanggal === tanggal),
    }
  }),
)

const baris = computed(() => {
  const isi = props.items
    .map((item) => {
      const s = strip(item, props.hariIni)
      return { s, p: potong(s, props.awal, HARI_PAPAN) }
    })
    // Yang lewat tenggat tidak ditarik ke papan yang seluruhnya di masa lalu atau jauh di depan.
    .filter((b): b is { s: Strip; p: Potong } => b.p !== null)
    .sort((a, b) => a.p.mulai - b.p.mulai || a.s.item.id - b.s.item.id)
  const nomor = lajur(isi.map((b) => b.p))
  return isi.map((b, i) => ({ ...b, lajur: nomor[i]! }))
})

const jumlahLajur = computed(() => Math.max(1, ...baris.value.map((b) => b.lajur + 1)))
const kolomHariIni = computed(() => hari.value.findIndex((h) => h.tanggal === props.hariIni))
</script>

<template>
  <section aria-labelledby="judul-papan" :aria-busy="memuat">
    <div class="kepala">
      <div>
        <h2 id="judul-papan" aria-live="polite">{{ judul }}</h2>
        <p>
          Tiap strip adalah satu episode, dari riset sampai terbit. Pilih tanggal untuk menambah
          episode, atau pilih strip untuk membuka dan mengubahnya.
        </p>
      </div>
      <div class="pindah">
        <button type="button" data-aksi="mundur" @click="emit('pindah', tambahHari(awal, -7))">
          Mundur seminggu
        </button>
        <button
          type="button"
          data-aksi="kini"
          :disabled="awal === baku"
          @click="emit('pindah', baku)"
        >
          Hari ini
        </button>
        <button type="button" data-aksi="maju" @click="emit('pindah', tambahHari(awal, 7))">
          Maju seminggu
        </button>
      </div>
    </div>

    <p v-if="memuat" role="status">Memuat jadwal...</p>
    <template v-if="galat">
      <p role="alert">{{ galat }}</p>
      <button type="button" data-aksi="ulang-papan" @click="emit('ulang')">Coba lagi</button>
    </template>

    <template v-else>
      <p v-if="target" data-bagian="target">
        {{ angka(target.terbit) }} dari {{ angka(target.jumlah) }} episode
        {{ target.periode === 'minggu' ? 'minggu' : 'bulan' }} ini (s.d.
        {{ tanggalData(target.sampai) }})
      </p>
      <p v-if="!memuat && !baris.length">Tidak ada episode di rentang tanggal ini.</p>
      <p v-if="terpotong" role="status">
        Terlalu banyak episode dalam satu bulan, hanya 200 pertama yang ditampilkan. Tanggal di
        akhir bulan bisa tampak kosong.
      </p>

      <!-- Bisa difokus agar papan lebar dapat digeser dengan papan ketik. -->
      <div class="geser" tabindex="0" role="region" aria-label="Papan jadwal">
        <div
          class="papan"
          :class="{ padat: jumlahLajur >= 3 }"
          :style="{ '--hari': HARI_PAPAN, '--baris': baris.length, '--lajur': jumlahLajur }"
        >
          <button
            v-for="(h, i) in hari"
            :key="h.tanggal"
            type="button"
            class="hr"
            :class="{ kini: h.tanggal === hariIni }"
            :style="{ '--d': i }"
            data-aksi="tanggal"
            :data-tanggal="h.tanggal"
            :aria-label="`Tambah episode pada ${h.label}${h.tanggal === hariIni ? ' (hari ini)' : ''}${h.momen.map((m) => `, ${m.nama}${m.perkiraan ? ' (perkiraan)' : ''}`).join('')}`"
            :aria-current="h.tanggal === hariIni ? 'date' : undefined"
            @click="emit('tambah', h.tanggal)"
          >
            {{ h.singkat }}
            <b>{{ h.angka }}</b>
            <em v-for="m in h.momen" :key="m.nama" class="momen">
              {{ m.nama }}<span v-if="m.perkiraan" class="kira"> (perkiraan)</span>
            </em>
          </button>
          <div
            v-if="kolomHariIni >= 0"
            class="jalur"
            :style="{ '--d': kolomHariIni }"
            aria-hidden="true"
          ></div>
          <button
            v-for="(b, i) in baris"
            :key="b.s.item.id"
            type="button"
            class="strip"
            :class="{ lewat: b.s.lewat }"
            :style="{
              '--s': b.p.mulai,
              '--n': b.p.lebar,
              '--r': i,
              '--l': b.lajur,
              '--kol': b.p.ukuran.map((u) => `minmax(0, ${u}fr)`).join(' '),
              // Papan tegak: tahap bertumpuk tidak boleh lebih pendek dari isinya.
              '--brs': b.p.ukuran
                .map((u, k) => `minmax(${b.p.sel[k]!.length > 1 ? 'min-content' : 0}, ${u}fr)`)
                .join(' '),
            }"
            data-aksi="item"
            :data-item="b.s.item.id"
            :aria-expanded="terbuka === b.s.item.id"
            @click="emit('ubah', b.s.item)"
          >
            <SelStrip
              :judul="b.s.item.judul"
              :status="NAMA_STATUS[b.s.item.status]"
              :sel="b.p.sel"
            />
          </button>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped src="./strip.css"></style>
<style scoped>
.pindah {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.geser {
  overflow-x: auto;
  border: 1px solid var(--bingkai);
  border-radius: var(--sudut);
}
.papan {
  --lebar-hari: calc(100% / var(--hari));
  display: grid;
  grid-template-columns: repeat(var(--hari), minmax(44px, 1fr));
  grid-auto-rows: auto;
  align-content: start;
  row-gap: 0.6rem;
  min-height: 16rem;
  padding-bottom: 0.8rem;
  background: repeating-linear-gradient(
    90deg,
    transparent 0 calc(var(--lebar-hari) - 1px),
    var(--rel) calc(var(--lebar-hari) - 1px) var(--lebar-hari)
  );
}
.hr {
  grid-row: 1;
  grid-column: calc(var(--d) + 1);
  /* Menimpa gaya button global yang menjajarkan isi ke samping. */
  flex-direction: column;
  justify-content: flex-start;
  gap: 0;
  min-width: 0;
  padding: 0.35rem 0.1rem;
  font: 0.84rem/1.25 var(--sempit);
  background: var(--kertas2);
  border: 0;
  border-bottom: 1px solid var(--bingkai);
  border-left: 1px solid var(--rel);
  border-radius: 0;
}
.hr b {
  display: block;
  font-size: 1.1rem;
}
.hr em {
  display: block;
  font-style: normal;
  font-size: 0.76rem;
  line-height: 1.15;
  color: var(--fokus);
  overflow-wrap: anywhere;
}
.kira {
  display: block;
  white-space: nowrap;
  font-size: 0.64rem;
}
.hr.kini,
.hr.kini:hover {
  background: var(--lime);
  color: var(--di-terang);
}
.hr.kini em {
  color: var(--di-terang);
}
.jalur {
  grid-column: calc(var(--d) + 1);
  grid-row: 2 / span calc(var(--baris) + 1);
  background: color-mix(in srgb, var(--lime) 25%, transparent);
  border-inline: 1px dashed var(--bingkai);
}
.strip {
  grid-column: calc(var(--s) + 1) / span var(--n);
  grid-row: calc(var(--r) + 2);
  z-index: 1;
  align-self: start;
}

/* Layar sempit: sumbu hari diputar tegak. */
@media (max-width: 1000px) {
  .papan {
    grid-template-columns: 3.5rem repeat(var(--lajur), minmax(9rem, 1fr));
    grid-template-rows: repeat(var(--hari), 48px);
    gap: 0 0.45rem;
    padding: 0 0.45rem 0 0;
    background: repeating-linear-gradient(transparent 0 47px, var(--rel) 47px 48px);
  }
  .hr {
    display: block;
    grid-column: 1;
    grid-row: calc(var(--d) + 1);
    border-left: 0;
    border-right: 1px solid var(--bingkai);
    border-bottom: 1px solid var(--rel);
    padding: 0;
  }
  .hr b {
    display: inline;
    margin-left: 0.25rem;
  }
  .hr em {
    font-size: 0.68rem;
    max-height: 2.4em;
    overflow: hidden;
  }
  .jalur {
    grid-column: 2 / -1;
    grid-row: calc(var(--d) + 1);
    border-inline: 0;
    border-block: 1px dashed var(--bingkai);
  }
  .strip {
    grid-column: calc(var(--l) + 2);
    grid-row: calc(var(--s) + 1) / span var(--n);
    align-self: stretch;
    display: grid;
    grid-template-columns: 3.9rem minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    align-items: stretch;
    border-left-width: 6px;
  }
  .strip :deep(.judul) {
    grid-column: 2;
    grid-row: 1;
    font-size: 0.95rem;
    align-self: center;
  }
  .strip :deep(.sel) {
    grid-column: 1;
    grid-row: 1;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: var(--brs);
    border-top: 0;
    border-right: 1px solid var(--garis);
  }
  .strip :deep(.kolom) {
    border-left: 0;
    border-top: 1px solid var(--garis);
  }
  .strip :deep(.kolom:first-child) {
    border-top: 0;
  }
  .strip :deep(i) {
    padding: 0.2rem 0.15rem;
  }
  /* Satu hari hanya setinggi 48px: tahap yang bertumpuk cukup namanya. */
  .strip :deep(.tumpuk i) {
    flex: none;
    padding-block: 0;
  }
  .strip :deep(.tumpuk i small) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .strip :deep(.status) {
    display: block;
    margin: 0;
  }
}

/* Ponsel dengan tiga lajur atau lebih: lajur dirapatkan, judul ditulis tegak. */
@media (max-width: 600px) {
  .papan.padat {
    grid-template-columns: 3.5rem repeat(var(--lajur), minmax(5.9rem, 1fr));
    column-gap: 0.25rem;
    padding-right: 0.25rem;
  }
  .padat .strip {
    grid-template-columns: 3.3rem minmax(0, 1fr);
  }
  /* Tepat dua baris tegak, supaya tidak ada huruf yang terpotong setengah. */
  .padat .strip :deep(.judul) {
    writing-mode: vertical-rl;
    justify-self: center;
    overflow: hidden;
    width: 2lh;
    max-width: 100%;
    padding: 0.35rem 0;
    font-size: 0.8rem;
    line-height: 1.15;
  }
  .padat .strip :deep(.status) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}
</style>
