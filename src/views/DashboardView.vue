<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, PERIODE, type BulanKalender, type Tunggakan, type UrutVideo } from '../api/klien'
import GarisWaktu from '../components/GarisWaktu.vue'
import GrafikHarian from '../components/GrafikHarian.vue'
import { angka, durasi, jam, tanggalData, tanggalPeriode, waktuTonton } from '../format'
import { ambilRentang, gabung, hariIniDi, strip, tambahHari, tanggalPendek } from '../jadwal'
import { useAkunStore } from '../stores/akun'
import { useDashboardStore } from '../stores/dashboard'
import { useKanalStore } from '../stores/kanal'
import { awal, pemuat, type Bagian } from '../stores/pemuat'

const URUT: Record<UrutVideo, string> = {
  views: 'Penayangan',
  menit_ditonton: 'Waktu tonton',
  sub_masuk: 'Subscriber didapat',
  terbit_pada: 'Tanggal terbit',
}

const kanal = useKanalStore()
const akun = useAkunStore()
const data = useDashboardStore()
const router = useRouter()

const daftar = computed(() => (kanal.keadaan.jenis === 'berhasil' ? kanal.keadaan.daftar : []))
const dipilih = computed(() => daftar.value.find((k) => k.id === data.kanalId))

const ringkasan = computed(() => data.ringkasan.isi)
const video = computed(() => data.video.isi)

const angkaPeriode = computed(() => {
  const agregat = ringkasan.value?.data.agregat
  return [
    ['Penayangan', angka(agregat?.views)],
    ['Waktu tonton', waktuTonton(agregat?.menit_ditonton)],
    ['Subscriber didapat', angka(agregat?.sub_masuk)],
    ['Subscriber hilang', angka(agregat?.sub_keluar)],
  ]
})

const grafik = computed(() => {
  const isi = ringkasan.value?.data
  if (!isi?.sampai_tanggal) return null
  const tanggal = tanggalPeriode(isi.sampai_tanggal, isi.periode)
  const hari = new Map(isi.harian.map((h) => [h.tanggal, h]))
  return {
    tanggal,
    views: tanggal.map((t) => hari.get(t)?.views ?? null),
    menit: tanggal.map((t) => hari.get(t)?.menit_ditonton ?? null),
  }
})

/** Hari yang dilihat garis waktu: dua hari ke belakang, dua belas ke depan. */
const HARI_KERJA = 15
const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))
const awalKerja = computed(() => tambahHari(hariIni.value, -2))
const jadwal = ref<Bagian<BulanKalender>>(awal())
const isiJadwal = pemuat<BulanKalender>(jadwal)
const muatJadwal = () => isiJadwal.muat(() => ambilRentang(awalKerja.value, HARI_KERJA))

const tunggakan = ref<Bagian<Tunggakan>>(awal())
const isiTunggakan = pemuat<Tunggakan>(tunggakan)
const muatTunggakan = () => isiTunggakan.muat(() => api.tertunggak())

const strips = computed(() =>
  gabung(jadwal.value.isi?.data.items ?? [], tunggakan.value.isi?.data.items ?? [])
    .filter((i) => i.status !== 'batal')
    .map((i) => strip(i, hariIni.value)),
)

/** Kalimat pembuka: yang lewat tenggat dulu, lalu yang jatuh hari ini. */
const tagihan = computed(() => {
  const cari = (keadaan: 'telat' | 'kini') =>
    strips.value.flatMap((s) =>
      s.sel
        .filter((t) => t.keadaan === keadaan && !(s.usai && t.kunci === 'terbit'))
        .map((t) => ({ tahap: t.nama, judul: s.item.judul, tanggal: t.tanggal })),
    )
  // Yang paling lama lewat disebut namanya; sisanya cukup jumlahnya.
  const telat = cari('telat').sort((a, b) => a.tanggal.localeCompare(b.tanggal))
  return { telat, kini: cari('kini') }
})

const judulHari = computed(() =>
  new Date(hariIni.value).toLocaleDateString('id-ID', { dateStyle: 'full', timeZone: 'UTC' }),
)

/** Hari grafik mengikuti waktu Pasifik, sama dengan angka hariannya. */
const hariTerbit = computed(() => {
  const hasil = new Map<string, string[]>()
  for (const v of data.terbaru.isi?.data.items ?? []) {
    if (v.terbit_pada === null) continue
    const t = hariIniPasifik(v.terbit_pada)
    hasil.set(t, [...(hasil.get(t) ?? []), v.judul ?? 'Video tanpa judul'])
  }
  return hasil
})
const hariIniPasifik = (iso: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date(iso))

const daftarTerbit = computed(() =>
  (grafik.value?.tanggal ?? []).flatMap((t) =>
    (hariTerbit.value.get(t) ?? []).map((judul) => ({ tanggal: t, judul })),
  ),
)

const SERI = { views: 'Penayangan', menit: 'Waktu tonton' } as const
const seri = ref<keyof typeof SERI>('views')

const menitDanJam = (menit: number) => `${angka(menit)} menit (${jam(menit)})`

// Waktu terbit adalah waktu sungguhan, jadi mengikuti zona pengguna.
const terbit = (iso: string | null) =>
  iso === null
    ? '-'
    : new Date(iso).toLocaleDateString('id-ID', {
        dateStyle: 'medium',
        timeZone: akun.pengguna?.zona_waktu ?? 'Asia/Jakarta',
      })

let dibuka = true
onUnmounted(() => (dibuka = false))

async function muat() {
  await kanal.muat()
  if (!dibuka || kanal.keadaan.jenis !== 'berhasil') return
  const id = (dipilih.value ?? kanal.keadaan.daftar[0])?.id
  if (id === undefined) await router.replace('/kanal')
  else await data.buka(id)
}

onMounted(() => Promise.all([muat(), muatJadwal(), muatTunggakan()]))
</script>

<template>
  <main>
    <div class="kepala">
      <div>
        <h1>Dashboard</h1>
        <p data-bagian="hari">{{ judulHari }}</p>
        <p v-if="jadwal.isi && !tunggakan.memuat" data-bagian="tagihan">
          <template v-for="t in tagihan.telat.slice(0, 1)" :key="t.judul + t.tahap">
            <span class="merah">{{ t.tahap }} "{{ t.judul }}" lewat tenggat</span>
            ({{ tanggalData(t.tanggal) }}).
          </template>
          <template v-if="tagihan.telat.length > 1">
            <RouterLink to="/kalender">
              {{ angka(tagihan.telat.length - 1) }} tenggat lain juga lewat</RouterLink
            >.
          </template>
          <template v-for="t in tagihan.kini.slice(0, 1)" :key="t.judul + t.tahap">
            {{ t.tahap }} "{{ t.judul }}" jatuh hari ini.
          </template>
          <template v-if="tagihan.kini.length > 1">
            <RouterLink to="/kalender">
              {{ angka(tagihan.kini.length - 1) }} lagi jatuh hari ini</RouterLink
            >.
          </template>
          <template v-if="!tagihan.telat.length && !tagihan.kini.length && !tunggakan.galat">
            Tidak ada tenggat yang lewat atau jatuh hari ini.
          </template>
        </p>
        <template v-if="tunggakan.galat">
          <p role="alert">Episode yang lewat tenggat gagal dimuat. {{ tunggakan.galat }}</p>
          <button type="button" data-aksi="ulang-tunggakan" @click="muatTunggakan">
            Coba lagi
          </button>
        </template>
        <p v-if="tunggakan.isi?.data.terpotong" role="status">
          Lebih dari 50 episode lewat tenggat, hanya 50 yang diambil.
        </p>
      </div>
      <div v-if="dipilih" class="kanal">
        <label v-if="daftar.length > 1">
          Kanal
          <select
            :value="data.kanalId"
            @change="data.buka(Number(($event.target as HTMLSelectElement).value))"
          >
            <option v-for="k in daftar" :key="k.id" :value="k.id">
              {{ k.judul ?? 'Kanal tanpa judul' }}
            </option>
          </select>
        </label>
        <h2>{{ dipilih.judul ?? 'Kanal tanpa judul' }}</h2>
      </div>
    </div>

    <p v-if="kanal.keadaan.jenis === 'memuat'" role="status">Memuat kanal...</p>
    <template v-else-if="kanal.keadaan.jenis === 'gagal'">
      <p role="alert">{{ kanal.keadaan.pesan }}</p>
      <button type="button" @click="muat">Coba lagi</button>
    </template>

    <template v-if="dipilih">
      <p v-for="k in daftar.filter((k) => k.status === 'terputus')" :key="k.id" role="alert">
        Kanal {{ k.judul ?? 'tanpa judul' }} terputus, angkanya tidak diperbarui.
        <RouterLink to="/kanal">Sambungkan lagi di halaman Kanal</RouterLink>.
      </p>
      <p v-if="dipilih.rekam_gagal" role="alert">
        Rekaman terakhir gagal, angka mungkin belum yang terbaru.
      </p>
    </template>

    <div class="waktu">
      <section
        v-if="dipilih"
        class="lalu"
        aria-labelledby="judul-ringkasan"
        :aria-busy="data.ringkasan.memuat"
      >
        <h2 id="judul-ringkasan">Yang sudah ditonton</h2>
        <div class="atur">
          <fieldset>
            <legend class="sr">Periode</legend>
            <label v-for="p in PERIODE" :key="p">
              <input
                type="radio"
                name="periode"
                :value="p"
                :checked="data.periode === p"
                @change="data.pilihPeriode(p)"
              />
              {{ p }} hari
            </label>
          </fieldset>
          <div class="pilihan" role="group" aria-label="Angka yang digambar">
            <button
              v-for="(nama, kunci) in SERI"
              :key="kunci"
              type="button"
              :data-seri="kunci"
              :aria-pressed="seri === kunci"
              @click="seri = kunci"
            >
              {{ nama }}
            </button>
          </div>
        </div>

        <p v-if="data.ringkasan.memuat" role="status">Memuat ringkasan...</p>
        <template v-if="data.ringkasan.galat">
          <p role="alert">{{ data.ringkasan.galat }}</p>
          <button type="button" data-aksi="ulang-ringkasan" @click="data.muatRingkasan">
            Coba lagi
          </button>
        </template>

        <div v-if="ringkasan" :class="{ basi: data.ringkasan.memuat }">
          <p v-if="ringkasan.meta.kecukupan === 'kosong'">
            {{
              dipilih.direkam_pada
                ? 'Belum ada angka harian dari YouTube.'
                : 'Angka kanal belum pernah direkam.'
            }}
          </p>
          <template v-else>
            <p v-if="ringkasan.meta.kecukupan === 'tipis'" role="note">
              Data masih tipis: hari pertama yang punya penayangan lebih baru dari awal periode,
              jadi angka belum mencakup {{ ringkasan.data.periode }} hari penuh.
            </p>
            <template v-if="grafik">
              <GrafikHarian
                :judul="seri === 'views' ? 'Penayangan harian' : 'Waktu tonton harian (menit)'"
                :tanggal="grafik.tanggal"
                :nilai="seri === 'views' ? grafik.views : grafik.menit"
                :format="seri === 'views' ? undefined : menitDanJam"
                :terbit="hariTerbit"
              />
              <ul v-if="daftarTerbit.length" class="bendera" aria-label="Hari terbit">
                <li v-for="(r, i) in daftarTerbit" :key="i">
                  {{ tanggalPendek(r.tanggal) }}<br />{{ r.judul }}
                </li>
              </ul>
              <p class="kecil">
                Batang gelap: hari ada episode terbit. Tanda "-": YouTube tidak memberi angka.
                Tanggal grafik mengikuti waktu Pasifik.
                <template v-if="(data.terbaru.isi?.data.total_halaman ?? 0) > 1">
                  Hanya 25 video terbaru yang ditandai.
                </template>
              </p>
            </template>
          </template>
        </div>
      </section>

      <GarisWaktu
        class="depan"
        :awal="awalKerja"
        :jumlah="HARI_KERJA"
        :hari-ini="hariIni"
        :strips="strips"
        :target="jadwal.isi?.data.target ?? null"
        :memuat="jadwal.memuat"
        :galat="jadwal.galat"
        :siap="jadwal.isi !== null"
        @ulang="muatJadwal"
      />
    </div>

    <template v-if="dipilih">
      <div v-if="ringkasan" class="angka" :class="{ basi: data.ringkasan.memuat }">
        <div class="sumber">
          <p v-if="ringkasan.meta.data_sampai">
            {{ ringkasan.data.periode }} hari, data sampai tanggal
            {{ tanggalData(ringkasan.meta.data_sampai) }}.
          </p>
          <p v-if="ringkasan.data.sub_total">
            Total subscriber: <strong>{{ angka(ringkasan.data.sub_total.nilai) }}</strong> (diambil
            {{ tanggalData(ringkasan.data.sub_total.tanggal) }}).
          </p>
          <p v-if="ringkasan.meta.kecukupan !== 'kosong' && !ringkasan.data.agregat">
            Angka periode ini belum terambil.
          </p>
        </div>
        <dl v-if="ringkasan.meta.kecukupan !== 'kosong'">
          <div v-for="[nama, nilai] in angkaPeriode" :key="nama">
            <dt>{{ nama }}</dt>
            <dd>{{ nilai }}</dd>
          </div>
        </dl>
      </div>

      <section class="wadah-video" aria-labelledby="judul-video" :aria-busy="data.video.memuat">
        <h2 id="judul-video">Video</h2>
        <p>
          <label>
            Urutkan (terbesar atau terbaru dulu)
            <select
              name="urut"
              :value="data.urut"
              @change="data.pilihUrut(($event.target as HTMLSelectElement).value as UrutVideo)"
            >
              <option v-for="(nama, kunci) in URUT" :key="kunci" :value="kunci">{{ nama }}</option>
            </select>
          </label>
        </p>
        <p v-if="data.video.memuat" role="status">Memuat video...</p>
        <template v-if="data.video.galat">
          <p role="alert">{{ data.video.galat }}</p>
          <button type="button" data-aksi="ulang-video" @click="data.muatVideo">Coba lagi</button>
        </template>

        <div v-if="video" :class="{ basi: data.video.memuat }">
          <p v-if="video.meta.data_sampai">
            Angka {{ video.data.periode }} hari, data sampai tanggal
            {{ tanggalData(video.meta.data_sampai) }}.
          </p>
          <p v-else>Belum ada tanggal data.</p>
          <p v-if="dipilih.video_gagal">
            Sebagian data per video gagal diambil pada rekaman terakhir.
          </p>

          <p v-if="video.meta.kecukupan === 'kosong'">Belum ada video.</p>
          <template v-else>
            <p v-if="video.meta.kecukupan === 'tipis'" role="note">Data video masih tipis.</p>
            <!-- Bisa difokus agar tabel lebar dapat digeser dengan papan ketik. -->
            <div class="gulir" tabindex="0" role="region" aria-labelledby="judul-video">
              <table role="table">
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col" role="columnheader">Judul</th>
                    <th scope="col" role="columnheader">Terbit</th>
                    <th scope="col" role="columnheader">Durasi</th>
                    <th scope="col" role="columnheader">Penayangan</th>
                    <th scope="col" role="columnheader">Waktu tonton</th>
                    <th scope="col" role="columnheader">Subscriber didapat</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  <tr v-for="v in video.data.items" :key="v.id" role="row">
                    <th scope="row" role="rowheader">{{ v.judul ?? '-' }}</th>
                    <td role="cell" data-label="Terbit">{{ terbit(v.terbit_pada) }}</td>
                    <td role="cell" data-label="Durasi">{{ durasi(v.durasi) }}</td>
                    <td role="cell" data-label="Penayangan">{{ angka(v.views) }}</td>
                    <td role="cell" data-label="Waktu tonton">
                      {{ waktuTonton(v.menit_ditonton) }}
                    </td>
                    <td role="cell" data-label="Subscriber didapat">{{ angka(v.sub_masuk) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              "-" berarti tidak ada angka dari YouTube (tanpa tayangan, atau di luar 200 video
              dengan tayangan terbanyak); urutan menurut angka hanya akurat di antara 200 itu.
            </p>
            <nav aria-label="Halaman video">
              <button
                type="button"
                data-aksi="sebelumnya"
                :disabled="data.video.memuat || video.data.halaman <= 1"
                @click="data.keHalaman(video.data.halaman - 1)"
              >
                Sebelumnya
              </button>
              Halaman {{ video.data.halaman }} dari {{ video.data.total_halaman }} ({{
                angka(video.data.total)
              }}
              video)
              <button
                type="button"
                data-aksi="berikutnya"
                :disabled="data.video.memuat || video.data.halaman >= video.data.total_halaman"
                @click="data.keHalaman(video.data.halaman + 1)"
              >
                Berikutnya
              </button>
            </nav>
          </template>
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
.kanal {
  text-align: right;
}
.kanal h2 {
  margin: 0;
  font-size: 1rem;
  color: var(--redup);
}
.waktu {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
  border: 1px solid var(--bingkai);
  border-radius: var(--sudut);
  overflow: hidden;
  background: var(--kertas2);
}
.lalu,
.depan {
  padding: 0.8rem;
  min-width: 0;
}
.depan {
  border-left: 4px solid var(--kopi);
  background: var(--papan);
}
.depan:only-child {
  grid-column: 1 / -1;
  border: 0;
}
.lalu h2 {
  margin: 0 0 0.5rem;
}
.atur {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}
fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.8rem;
  border: 0;
  margin: 0;
  padding: 0;
}
fieldset label {
  white-space: nowrap;
  min-height: 2rem;
  display: inline-flex;
  align-items: center;
}
.pilihan {
  display: flex;
  font-family: var(--sempit);
}
.pilihan button {
  border-radius: 0;
  min-height: 36px;
  padding: 0.2rem 0.7rem;
}
.pilihan button + button {
  border-left: 0;
}
.pilihan [aria-pressed='true'] {
  background: var(--kopi);
  color: var(--kertas);
}
.bendera {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
  padding: 0;
  margin: 0.25rem 0;
  font: 0.8rem/1.25 var(--sempit);
}
.bendera li {
  flex: 1 1 6rem;
  border-left: 2px solid var(--kopi);
  padding-left: 0.3rem;
}
.basi {
  opacity: 0.5;
}

.angka {
  background: var(--kertas);
  border: 1px solid var(--bingkai);
  border-left: 9px solid var(--kopi);
  border-radius: var(--sudut);
  box-shadow: 0 2px 0 var(--rel);
  margin: 1rem 0;
}
.sumber {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1.5rem;
  padding: 0.25rem 0.8rem;
  font-size: 0.9rem;
  color: var(--redup);
}
dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  margin: 0;
}
dl > div {
  padding: 0.5rem 0.8rem;
  border-top: 1px solid var(--garis);
  border-left: 1px solid var(--garis);
  margin-left: -1px;
}
dt {
  font-size: 0.84rem;
  color: var(--redup);
}
dd {
  margin: 0;
  font: 600 1.35rem/1.2 var(--sempit);
}

.wadah-video {
  container-type: inline-size;
}
.gulir {
  overflow-x: auto;
}
th,
td {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  font-weight: normal;
}
th:first-child {
  text-align: left;
  white-space: normal;
  min-width: 11rem;
}
thead th,
tbody th {
  font-weight: 600;
}
nav {
  margin-top: 0.75rem;
}

/* Ruang sempit: tiap video jadi satu kartu, tidak ada kolom yang terpotong. */
@container (max-width: 46rem) {
  table,
  tbody,
  tr,
  th,
  td {
    display: block;
  }
  thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  tbody tr {
    border-top: 1px solid var(--bingkai);
    padding: 0.4rem 0.7rem;
  }
  tbody tr:first-child {
    border-top: 0;
  }
  tbody th {
    min-width: 0;
    border: 0;
    padding: 0.2rem 0;
    overflow-wrap: anywhere;
  }
  td {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    border: 0;
    padding: 0.1rem 0;
    white-space: normal;
  }
  td::before {
    content: attr(data-label);
    color: var(--redup);
    text-align: left;
  }
}

@media (max-width: 1000px) {
  .waktu {
    display: flex;
    flex-direction: column;
  }
  .depan {
    order: -1;
    border: 0;
    border-bottom: 4px solid var(--kopi);
  }
  .kanal {
    text-align: left;
  }
}
</style>
