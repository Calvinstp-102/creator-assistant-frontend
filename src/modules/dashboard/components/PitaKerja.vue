<script setup lang="ts">
// Pita 15 hari: desktop mendatar (satu lajur per episode), HP menurun (satu baris per hari).
import { computed } from 'vue'
import { modulAktif } from '../../../global/app'
import { type Momen } from '../../rencana/api'
import {
  selisihHari,
  tambahHari,
  tanggalPendek,
  type SelTahap,
  type Strip,
} from '../../../global/jadwal'

const props = defineProps<{
  awal: string
  jumlah: number
  hariIni: string
  strips: Strip[]
  momen: Momen[]
}>()

interface Kotak {
  kunci: string
  id: string
  kolom: number
  lebar: number
  nama: string
  judul: string
  jenis: 'telat' | 'kini' | 'ok' | 'terbit' | 'biasa'
  label: string
}

const hari = computed(() =>
  Array.from({ length: props.jumlah }, (_, i) => {
    const tanggal = tambahHari(props.awal, i)
    const d = new Date(tanggal)
    return {
      tanggal,
      nama: d.toLocaleDateString('id-ID', { weekday: 'short', timeZone: 'UTC' }),
      angka: d.getUTCDate(),
    }
  }),
)
const kolomHariIni = computed(() => selisihHari(props.awal, props.hariIni))

function jenis(sel: SelTahap[]): Kotak['jenis'] {
  if (sel.some((s) => s.keadaan === 'telat')) return 'telat'
  if (sel.some((s) => s.keadaan === 'kini' && s.kunci !== 'terbit')) return 'kini'
  if (sel.some((s) => s.kunci === 'terbit')) return 'terbit'
  return sel.every((s) => s.keadaan === 'ok') ? 'ok' : 'biasa'
}

/** Satu lajur per episode; tahap sekolom digabung; yang tertinggal memanjang sampai hari ini. */
const lajur = computed(() =>
  props.strips
    .map((s) => {
      const perKolom = new Map<number, SelTahap[]>()
      for (const sel of s.sel) {
        let kolom = selisihHari(props.awal, sel.tanggal)
        // Yang tertinggal dari sebelum jendela tetap terlihat di kolom pertama.
        if (kolom < 0 && sel.keadaan === 'telat') kolom = 0
        if (kolom < 0 || kolom >= props.jumlah) continue
        perKolom.set(kolom, [...(perKolom.get(kolom) ?? []), sel])
      }
      const urut = [...perKolom].sort(([a], [b]) => a - b)
      return urut.map(([kolom, sel], i): Kotak => {
        const j = jenis(sel)
        const batas = Math.min(urut[i + 1]?.[0] ?? props.jumlah, kolomHariIni.value)
        const nama = sel.map((t) => t.nama).join(' + ')
        const keadaan =
          j === 'telat' ? 'tertinggal' : sel.every((t) => t.keadaan === 'ok') ? 'selesai' : ''
        return {
          kunci: `${s.item.id}-${kolom}`,
          id: s.item.id,
          kolom,
          lebar: j === 'telat' ? Math.max(1, batas - kolom) : 1,
          nama: keadaan === 'selesai' ? `${nama} ✓` : nama,
          judul: s.item.judul,
          jenis: j,
          label: [`${nama} ${s.item.judul}`, tanggalPendek(sel[0]!.tanggal), keadaan]
            .filter(Boolean)
            .join(', '),
        }
      })
    })
    .filter((l) => l.length)
    .sort((a, b) => a[0]!.kolom - b[0]!.kolom),
)

const namaMomen = (m: Momen) => (m.perkiraan ? `⚐ ${m.nama}, perkiraan` : `⚑ ${m.nama}`)
const momenTampil = computed(() => {
  const isi = props.momen
    .map((m) => ({ ...m, kolom: selisihHari(props.awal, m.tanggal) }))
    .filter((m) => m.kolom >= 0 && m.kolom < props.jumlah)
    .sort((a, b) => a.kolom - b.kolom)
  return isi.map((m, i) => ({
    ...m,
    lebar: Math.max(1, (isi[i + 1]?.kolom ?? props.jumlah) - m.kolom),
  }))
})

const perHari = computed(() => {
  const kotak = lajur.value.flat()
  return hari.value.map((h, i) => ({
    ...h,
    kotak: kotak.filter((k) => k.kolom === i),
    momen: momenTampil.value.filter((m) => m.kolom === i),
  }))
})
/** Hari kosong di ujung pita diringkas jadi satu kalimat. */
const terisi = computed(() => {
  const akhir = perHari.value.reduce(
    (a, h, i) => (h.kotak.length || h.momen.length ? i : a),
    Math.max(0, kolomHariIni.value),
  )
  return perHari.value.slice(0, akhir + 1)
})
const sisaKosong = computed(() => perHari.value.slice(terisi.value.length))

const tujuan = (id: string) => (modulAktif('episode') ? `/episode/${id}` : '/kalender')
</script>

<template>
  <section class="pita" aria-labelledby="judul-pita">
    <div class="perforasi" aria-hidden="true"></div>
    <div class="kepala-pita">
      <h2 id="judul-pita">Pita {{ jumlah }} hari</h2>
      <div class="catatan"><slot /></div>
    </div>

    <p v-if="!lajur.length" class="nihil">
      Tidak ada tahap di {{ jumlah }} hari ini. <RouterLink to="/kalender">Buka Jadwal</RouterLink>
    </p>

    <div class="datar" tabindex="0" role="region" aria-labelledby="judul-pita">
      <div class="isi" :style="{ '--n': jumlah }">
        <div class="momen">
          <span
            v-for="m in momenTampil"
            :key="m.kolom + m.nama"
            :class="{ kira: m.perkiraan }"
            :style="{ '--k': m.kolom, '--l': m.lebar }"
            :title="namaMomen(m)"
          >
            {{ namaMomen(m) }}
          </span>
        </div>
        <div class="tanggal">
          <div
            v-for="h in hari"
            :key="h.tanggal"
            class="mono"
            :class="{ kini: h.tanggal === hariIni }"
          >
            {{ h.nama }}<br /><span class="wide">{{ h.angka }}</span>
          </div>
        </div>
        <div class="papan">
          <div v-for="(l, i) in lajur" :key="i" class="lajur">
            <RouterLink
              v-for="k in l"
              :key="k.kunci"
              :to="tujuan(k.id)"
              class="kotak splice"
              :class="k.jenis"
              :style="{ '--k': k.kolom, '--l': k.lebar }"
              :aria-label="k.label"
              :title="k.label"
            >
              <b>{{ k.nama }}</b>
              <span>{{ k.judul }}</span>
            </RouterLink>
          </div>
        </div>
        <template v-if="kolomHariIni >= 0 && kolomHariIni < jumlah">
          <div class="garis" :style="{ '--k': kolomHariIni }" aria-hidden="true"></div>
          <div class="sekarang" :style="{ '--k': kolomHariIni }">SEKARANG</div>
        </template>
      </div>
    </div>

    <ol class="turun">
      <template v-for="h in terisi" :key="h.tanggal">
        <li v-if="h.tanggal === hariIni" class="penanda">
          <span>SEKARANG</span><i aria-hidden="true"></i>
        </li>
        <li>
          <div class="mono" :class="{ kini: h.tanggal === hariIni }">
            {{ h.nama }}<br /><span class="wide">{{ h.angka }}</span>
          </div>
          <div class="hari-isi">
            <RouterLink
              v-for="k in h.kotak"
              :key="k.kunci"
              :to="tujuan(k.id)"
              class="kotak splice"
              :class="k.jenis"
              :aria-label="k.label"
            >
              <b>{{ k.nama }}</b>
              <span>{{ k.judul }}</span>
            </RouterLink>
            <small v-for="m in h.momen" :key="m.nama">{{ namaMomen(m) }}</small>
            <small v-if="!h.kotak.length && !h.momen.length">kosong</small>
          </div>
        </li>
      </template>
    </ol>
    <p v-if="sisaKosong.length" class="sisa">
      {{ tanggalPendek(sisaKosong[0]!.tanggal) }}
      <template v-if="sisaKosong.length > 1">
        sampai {{ tanggalPendek(sisaKosong.at(-1)!.tanggal) }}
      </template>
      kosong.
    </p>
    <div v-if="$slots.hp" class="catatan-hp"><slot name="hp" /></div>

    <div class="perforasi" aria-hidden="true"></div>
  </section>
</template>

<style scoped>
.pita {
  background: var(--tape);
  color: var(--tapeink);
  padding: 10px 0 8px;
}
.pita :focus-visible {
  outline-color: var(--aksen-pita);
}
.perforasi {
  height: 10px;
  background: repeating-linear-gradient(
    90deg,
    transparent 0 10px,
    var(--bg) 10px 18px,
    transparent 18px 28px
  );
}
.kepala-pita {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0 16px;
  padding: 12px 20px 6px;
}
.kepala-pita h2 {
  margin: 0;
  font-size: 18px;
}
.catatan {
  color: var(--tapemut);
}
.nihil,
.sisa {
  padding: 0 20px;
  color: var(--tapemut);
}
.datar {
  overflow: auto hidden;
}
.isi {
  position: relative;
  /* 1366 px dengan bilah samping Warung pop: kartu sekitar 1050 px. */
  min-width: 990px;
  margin: 0 20px;
  /* Baris sendiri untuk label SEKARANG, supaya tidak menimpa nama hari besar. */
  padding-top: 24px;
  --satu: calc(100% / var(--n));
}
.momen {
  position: relative;
  height: 30px;
  font-size: 12px;
  line-height: 26px;
}
.momen span {
  position: absolute;
  left: calc(var(--k) * var(--satu));
  width: calc(var(--l) * var(--satu));
  padding-left: 6px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.momen .kira {
  color: var(--tapemut);
}
.tanggal {
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  border-bottom: 1px solid var(--tapeline);
}
.mono {
  font-size: 11px;
  color: var(--tapemut);
}
.tanggal > div {
  border-left: 1px solid var(--tapeline);
  padding: 6px 0 6px 6px;
}
.tanggal .wide {
  font-size: 20px;
  color: var(--tapeink);
}
.mono.kini,
.mono.kini .wide {
  color: var(--aksen-pita);
}
.papan {
  min-height: 72px;
  padding: 10px 0 4px;
  background: repeating-linear-gradient(
    90deg,
    var(--tapeline) 0 1px,
    transparent 1px calc(100% / var(--n))
  );
}
.lajur {
  position: relative;
  height: 62px;
}
.kotak {
  display: flex;
  flex-direction: column;
  justify-content: center;
  text-decoration: none;
  line-height: 1.15;
  background: var(--tapeline);
  color: var(--tapeink);
}
.splice {
  clip-path: polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%);
}
.splice:focus-visible {
  clip-path: none;
}
.kotak.telat {
  background: var(--coral);
  color: var(--di-coral);
}
.kotak.kini {
  background: var(--lime);
  color: var(--di-terang);
}
.kotak.terbit {
  background: var(--tapeink);
  color: var(--tape);
}
.kotak b,
.kotak span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.lajur .kotak {
  position: absolute;
  top: 0;
  left: calc(var(--k) * var(--satu) + 1px);
  width: calc(var(--l) * var(--satu) - 2px);
  height: 52px;
  padding: 0 5px;
  text-align: center;
  font-size: 13px;
}
.garis {
  position: absolute;
  left: calc(var(--k) * var(--satu) - 1px);
  top: 22px;
  bottom: -4px;
  width: 3px;
  background: var(--aksen-pita);
  pointer-events: none;
}
.sekarang {
  position: absolute;
  top: 2px;
  left: max(0px, calc(var(--k) * var(--satu) - 48px));
  width: 96px;
  padding: 2px 8px;
  background: var(--lime);
  color: var(--di-terang);
  font-size: 11px;
  font-weight: 800;
  text-align: center;
}
.turun,
.sisa,
.catatan-hp {
  display: none;
}

@media (max-width: 700px) {
  .pita {
    padding: 8px 0;
  }
  .kepala-pita {
    padding: 10px 18px;
  }
  .kepala-pita h2 {
    font-size: 17px;
  }
  .nihil,
  .sisa {
    padding: 0 18px;
  }
  /* Di HP catatan pindah ke bawah pita. */
  .datar,
  .catatan {
    display: none;
  }
  .sisa {
    display: block;
  }
  .catatan-hp {
    display: block;
    padding: 0 18px 8px;
    color: var(--tapemut);
  }
  .turun {
    display: block;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .turun li {
    display: grid;
    grid-template-columns: 52px minmax(0, 1fr);
    gap: 12px;
    padding: 8px 18px;
  }
  .turun .mono .wide {
    font-size: 24px;
    color: var(--tapeink);
  }
  .turun .mono.kini .wide {
    color: var(--aksen-pita);
  }
  .turun .penanda {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 0;
  }
  .penanda span {
    padding: 2px 10px;
    background: var(--lime);
    color: var(--di-terang);
    font-size: 11px;
    font-weight: 800;
  }
  .penanda i {
    flex: 1;
    height: 3px;
    background: var(--aksen-pita);
  }
  .hari-isi {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    min-width: 0;
  }
  .hari-isi small {
    color: var(--tapemut);
    font-size: 13px;
  }
  .hari-isi .kotak {
    flex-direction: row;
    justify-content: flex-start;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 4px 20px;
  }
  .hari-isi .kotak b {
    flex: none;
  }
}
</style>
