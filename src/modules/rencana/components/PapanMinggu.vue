<script setup lang="ts">
// Kepala halaman Jadwal dan tampilan minggu: tujuh kolom di desktop, daftar di HP.
import { computed, useTemplateRef } from 'vue'
import { type KalenderItem } from '../../../global/api'
import { type Momen, type Target } from '../api'
import {
  angka,
  NAMA_STATUS,
  rentangTanggal,
  tanggalData,
  tanggalLengkap,
} from '../../../global/format'
import {
  selisihHari,
  seninDari,
  tambahHari,
  tanggalPendek,
  type Acara,
} from '../../../global/jadwal'
import { modulAktif } from '../../../global/app'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'

const props = defineProps<{
  /** Senin minggu yang tampil. */
  awal: string
  /** YYYY-MM-DD di zona pengguna. */
  hariIni: string
  acara: Map<string, Acara[]>
  momen: Momen[]
  target: Target | null
  memuat: boolean
  galat: string
  terpotong: boolean
}>()

const emit = defineEmits<{
  pindah: [senin: string]
  tambah: [tanggal: string]
  buka: [item: KalenderItem]
  ulang: []
}>()

const judulMinggu = useTemplateRef<HTMLElement>('judulMinggu')
defineExpose({ fokus: () => judulMinggu.value?.focus() })

const mingguIni = computed(() => seninDari(props.hariIni))
const keBulan = () => document.getElementById('kalender-bulan')?.scrollIntoView?.()

const utc = (iso: string, opsi: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('id-ID', { ...opsi, timeZone: 'UTC' })

const hari = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const tanggal = tambahHari(props.awal, i)
    return {
      tanggal,
      singkat: utc(tanggal, { weekday: 'short' }),
      angka: Number(tanggal.slice(8)),
      label: tanggalLengkap(tanggal),
      momen: props.momen.filter((m) => m.tanggal === tanggal),
      acara: props.acara.get(tanggal) ?? [],
    }
  }),
)
const kosong = computed(() => hari.value.every((h) => !h.acara.length))

/** Yang lewat tenggat sebelum minggu ini tidak punya kolom, jadi didaftar di atas. */
const tertinggal = computed(() =>
  props.awal === mingguIni.value
    ? [...props.acara]
        .filter(([tanggal]) => tanggal < props.awal)
        .sort(([a], [b]) => a.localeCompare(b))
        .flatMap(([, isi]) => isi.filter((a) => a.sel.keadaan === 'telat'))
    : [],
)

function kepingan({ item, sel }: Acara) {
  const telat = sel.keadaan === 'telat'
  const terbit = sel.kunci === 'terbit'
  const kelas = telat ? 'telat' : terbit && sel.keadaan !== 'batal' ? 'terbit' : sel.keadaan
  let catatan = ''
  if (telat) catatan = `telat ${selisihHari(sel.tanggal, props.hariIni)} hari`
  else if (terbit) catatan = NAMA_STATUS[item.status].toLowerCase()
  else if (sel.keadaan === 'ok') catatan = 'selesai'
  else if (sel.keadaan === 'batal') catatan = 'batal'
  return {
    kelas,
    tanda: telat ? '▲' : sel.keadaan === 'ok' ? '✓' : sel.keadaan === 'batal' ? '✕' : '',
    judul: terbit ? item.judul : `${sel.nama}: ${item.judul}`,
    catatan,
  }
}
</script>

<template>
  <section aria-labelledby="judul-papan" :aria-busy="memuat">
    <div class="kepala">
      <div>
        <h1>Jadwal</h1>
        <h2 id="judul-papan" ref="judulMinggu" tabindex="-1" aria-live="polite">
          {{ rentangTanggal(awal, tambahHari(awal, 6)) }}
        </h2>
      </div>
      <div class="pindah">
        <button
          type="button"
          class="panah"
          data-aksi="mundur"
          aria-label="Minggu sebelumnya"
          @click="emit('pindah', tambahHari(awal, -7))"
        >
          <span aria-hidden="true">‹</span>
        </button>
        <button
          type="button"
          class="btn thin"
          data-aksi="kini"
          :disabled="awal === mingguIni"
          @click="emit('pindah', mingguIni)"
        >
          Hari ini
        </button>
        <button
          type="button"
          class="panah"
          data-aksi="maju"
          aria-label="Minggu berikutnya"
          @click="emit('pindah', tambahHari(awal, 7))"
        >
          <span aria-hidden="true">›</span>
        </button>
        <button type="button" class="btn utama" data-aksi="baru" @click="emit('tambah', '')">
          <span aria-hidden="true">+</span> Episode baru
        </button>
      </div>
    </div>

    <nav class="tautan-lain terkait" aria-label="Terkait">
      <a href="#kalender-bulan" class="btn thin" @click.prevent="keBulan">Lihat kalender bulan</a>
      <RouterLink v-if="modulAktif('laporan')" to="/laporan">Laporan mingguan</RouterLink>
      <RouterLink v-if="modulAktif('episode')" to="/ide">Ide tersimpan</RouterLink>
      <RouterLink to="/rencana" class="btn">Susun rencana minggu depan</RouterLink>
    </nav>

    <p v-if="memuat" role="status">Memuat jadwal...</p>
    <KotakKeadaan v-if="galat" nada="gagal" judul="Jadwal gagal dimuat">
      <p role="alert">{{ galat }}</p>
      <template #aksi>
        <button type="button" class="btn" data-aksi="ulang-papan" @click="emit('ulang')">
          Coba lagi
        </button>
      </template>
    </KotakKeadaan>

    <template v-else>
      <p v-if="target" data-bagian="target">
        {{ angka(target.terbit) }} dari {{ angka(target.jumlah) }} episode
        {{ target.periode === 'minggu' ? 'minggu' : 'bulan' }} ini (s.d.
        {{ tanggalData(target.sampai) }})
      </p>
      <p v-if="terpotong" role="status">
        Terlalu banyak episode dalam satu bulan, hanya 200 pertama yang ditampilkan. Tanggal di
        akhir bulan bisa tampak kosong.
      </p>
      <p v-if="!memuat && kosong">Minggu ini kosong. Tambah episode atau susun rencana.</p>

      <div v-if="tertinggal.length" class="tertinggal">
        <h3>Lewat tenggat sebelum minggu ini</h3>
        <ul>
          <li v-for="a in tertinggal" :key="`${a.item.id}-${a.sel.kunci}`">
            <button
              type="button"
              class="keping telat"
              data-aksi="item"
              :data-item="a.item.id"
              @click="emit('buka', a.item)"
            >
              <span aria-hidden="true">▲</span> {{ kepingan(a).judul }}
              <small>{{ tanggalPendek(a.sel.tanggal) }}, {{ kepingan(a).catatan }}</small>
            </button>
          </li>
        </ul>
      </div>

      <ol class="minggu">
        <li
          v-for="h in hari"
          :key="h.tanggal"
          class="hari"
          :class="{ kini: h.tanggal === hariIni }"
        >
          <button
            type="button"
            class="nomor"
            data-aksi="tanggal"
            :data-tanggal="h.tanggal"
            :aria-label="`Tambah episode pada ${h.label}${h.tanggal === hariIni ? ' (hari ini)' : ''}${h.momen.map((m) => `, ${m.nama}${m.perkiraan ? ' (perkiraan)' : ''}`).join('')}`"
            :aria-current="h.tanggal === hariIni ? 'date' : undefined"
            @click="emit('tambah', h.tanggal)"
          >
            <span class="mono">
              {{ h.singkat }}<span v-if="h.tanggal === hariIni" class="kini-teks"> · hari ini</span>
            </span>
            <b class="wide">{{ h.angka }}</b>
          </button>
          <div class="isi">
            <button
              v-for="a in h.acara"
              :key="`${a.item.id}-${a.sel.kunci}`"
              type="button"
              class="keping"
              :class="kepingan(a).kelas"
              data-aksi="item"
              :data-item="a.item.id"
              @click="emit('buka', a.item)"
            >
              <span v-if="kepingan(a).tanda" aria-hidden="true">{{ kepingan(a).tanda }}</span>
              {{ kepingan(a).judul }}
              <small v-if="kepingan(a).catatan">{{ kepingan(a).catatan }}</small>
            </button>
            <p v-for="m in h.momen" :key="m.nama" class="momen">
              <span aria-hidden="true">{{ m.perkiraan ? '⚐' : '⚑' }}</span>
              {{ m.nama }}{{ m.perkiraan ? ' (perkiraan)' : '' }}
            </p>
            <span v-if="!h.acara.length && !h.momen.length" class="hampa">kosong</span>
          </div>
        </li>
      </ol>
    </template>
  </section>
</template>

<style scoped src="./keping.css"></style>
<style scoped>
h1 {
  font-size: clamp(28px, 3.6vw, 46px);
  margin: 0;
}
h2 {
  margin: 0.25rem 0 0;
  font: 400 1rem var(--huruf);
  color: var(--mut);
}
h3 {
  font-size: 1rem;
  margin: 0 0 0.4rem;
}
.pindah {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.panah {
  width: 44px;
  padding: 0;
  border: 0;
  font-size: 1.6rem;
}
.terkait {
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}
.minggu {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
  list-style: none;
  padding: 0;
  margin: 1rem 0;
}
.hari {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  min-height: 230px;
  padding: 0 4px 8px;
  border-left: 1px solid var(--hair);
}
.hari.kini {
  border-left: 4px solid var(--lime);
}
.nomor {
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 0;
  padding: 0;
  border: 0;
  text-align: left;
}
.nomor .mono {
  font-size: 12px;
  color: var(--mut);
  font-weight: 400;
}
.nomor b {
  font-size: 30px;
  line-height: 1.1;
}
.isi {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.momen {
  margin: 0;
  padding: 8px 10px;
  border: 1px dashed var(--mut);
  font-size: 13px;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.hampa {
  display: none;
  color: var(--mut);
}
.tertinggal ul {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  list-style: none;
  padding: 0;
  margin: 0;
}

@container halaman (max-width: 900px) {
  .minggu {
    display: block;
  }
  .hari {
    display: grid;
    grid-template-columns: 56px minmax(0, 1fr);
    gap: 10px;
    min-height: 0;
    padding: 8px 0;
    border-left: 0;
    border-top: 1px solid var(--hair);
  }
  .hari.kini {
    border-left: 0;
    border-top: 4px solid var(--lime);
  }
  .nomor b {
    font-size: 22px;
  }
  .kini-teks {
    display: none;
  }
  .isi {
    justify-content: center;
  }
  .hampa {
    display: inline;
  }
}
</style>
