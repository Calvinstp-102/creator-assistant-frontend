<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { PERIODE, type UrutVideo } from '../api/klien'
import GrafikHarian from '../components/GrafikHarian.vue'
import { angka, durasi, jam, tanggalData, tanggalPeriode, waktuTonton } from '../format'
import { useAkunStore } from '../stores/akun'
import { useDashboardStore } from '../stores/dashboard'
import { useKanalStore } from '../stores/kanal'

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

onMounted(muat)
</script>

<template>
  <main>
    <h1>Dashboard</h1>

    <p v-if="kanal.keadaan.jenis === 'memuat'" role="status">Memuat kanal...</p>
    <template v-else-if="kanal.keadaan.jenis === 'gagal'">
      <p role="alert">{{ kanal.keadaan.pesan }}</p>
      <button type="button" @click="muat">Coba lagi</button>
    </template>

    <template v-else-if="dipilih">
      <p v-if="daftar.length > 1">
        <label>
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
      </p>
      <h2>{{ dipilih.judul ?? 'Kanal tanpa judul' }}</h2>

      <p v-for="k in daftar.filter((k) => k.status === 'terputus')" :key="k.id" role="alert">
        Kanal {{ k.judul ?? 'tanpa judul' }} terputus, angkanya tidak diperbarui.
        <RouterLink to="/kanal">Sambungkan lagi di halaman Kanal</RouterLink>.
      </p>
      <p v-if="dipilih.rekam_gagal" role="alert">
        Rekaman terakhir gagal, angka mungkin belum yang terbaru.
      </p>

      <fieldset>
        <legend>Periode</legend>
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

      <section aria-labelledby="judul-ringkasan" :aria-busy="data.ringkasan.memuat">
        <h3 id="judul-ringkasan">Ringkasan</h3>
        <p v-if="data.ringkasan.memuat" role="status">Memuat ringkasan...</p>
        <template v-if="data.ringkasan.galat">
          <p role="alert">{{ data.ringkasan.galat }}</p>
          <button type="button" data-aksi="ulang-ringkasan" @click="data.muatRingkasan">
            Coba lagi
          </button>
        </template>

        <div v-if="ringkasan" :class="{ basi: data.ringkasan.memuat }">
          <p v-if="ringkasan.meta.data_sampai">
            {{ ringkasan.data.periode }} hari, data sampai tanggal
            {{ tanggalData(ringkasan.meta.data_sampai) }}.
          </p>
          <p v-if="ringkasan.data.sub_total">
            Total subscriber: <strong>{{ angka(ringkasan.data.sub_total.nilai) }}</strong> (diambil
            {{ tanggalData(ringkasan.data.sub_total.tanggal) }}).
          </p>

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
            <p v-if="!ringkasan.data.agregat">Angka periode ini belum terambil.</p>
            <dl>
              <div v-for="[nama, nilai] in angkaPeriode" :key="nama">
                <dt>{{ nama }}</dt>
                <dd>{{ nilai }}</dd>
              </div>
            </dl>
            <template v-if="grafik">
              <GrafikHarian
                judul="Penayangan harian"
                :tanggal="grafik.tanggal"
                :nilai="grafik.views"
              />
              <GrafikHarian
                judul="Waktu tonton harian (menit)"
                :tanggal="grafik.tanggal"
                :nilai="grafik.menit"
                :format="menitDanJam"
              />
            </template>
          </template>
        </div>
      </section>

      <section aria-labelledby="judul-video" :aria-busy="data.video.memuat">
        <h3 id="judul-video">Video</h3>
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
              <table>
                <thead>
                  <tr>
                    <th scope="col">Judul</th>
                    <th scope="col">Terbit</th>
                    <th scope="col">Durasi</th>
                    <th scope="col">Penayangan</th>
                    <th scope="col">Waktu tonton</th>
                    <th scope="col">Subscriber didapat</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="v in video.data.items" :key="v.id">
                    <th scope="row">{{ v.judul ?? '-' }}</th>
                    <td>{{ terbit(v.terbit_pada) }}</td>
                    <td>{{ durasi(v.durasi) }}</td>
                    <td>{{ angka(v.views) }}</td>
                    <td>{{ waktuTonton(v.menit_ditonton) }}</td>
                    <td>{{ angka(v.sub_masuk) }}</td>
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
main {
  max-width: 60rem;
}
fieldset label {
  margin-right: 1rem;
  white-space: nowrap;
}
.basi {
  opacity: 0.5;
}
dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
}
dt {
  color: #666666;
}
dd {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
}
.gulir {
  overflow-x: auto;
}
table {
  border-collapse: collapse;
  width: 100%;
}
th,
td {
  padding: 0.5rem;
  border-bottom: 1px solid #e7e7e7;
  text-align: right;
  white-space: nowrap;
}
th:first-child {
  text-align: left;
  white-space: normal;
  min-width: 12rem;
}
td {
  font-variant-numeric: tabular-nums;
}
nav {
  margin-top: 0.75rem;
}
</style>
