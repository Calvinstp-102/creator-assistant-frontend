<script setup lang="ts">
// Grafik harian, angka periode, dan tabel video satu kanal.
import { onMounted } from 'vue'
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import GrafikHarian from './GrafikHarian.vue'
import { type UrutVideo } from '../api'
import { angka, durasi, jamMenit, tanggalData } from '../../../global/format'
import { tanggalPendek } from '../../../global/jadwal'
import { KOLOM, menitDanJam, SERI, URUT, useAngkaKanal } from '../useAngkaKanal'

const {
  data,
  dibuka: dipilih,
  ringkasan,
  video,
  angkaPeriode,
  grafik,
  hariTerbit,
  daftarTerbit,
  seri,
  terbit,
  buka,
} = useAngkaKanal()

onMounted(buka)
</script>
<template>
  <div>
    <!-- Komponen ini hanya dipasang bila ada kanal; nama kanal di judul halaman dari YouTube. -->
    <AsalYoutube />
    <section :aria-busy="data.ringkasan.memuat" aria-label="Ringkasan">
      <KeadaanMemuat v-if="data.ringkasan.memuat">Memuat ringkasan...</KeadaanMemuat>
      <KotakGagal
        v-if="data.ringkasan.galat"
        judul="Angka gagal dimuat"
        :pesan="data.ringkasan.galat"
        aksi="ulang-ringkasan"
        @ulang="data.muatRingkasan"
      />

      <div v-if="ringkasan" :class="{ basi: data.ringkasan.memuat }">
        <p v-if="ringkasan.meta.data_sampai" class="kecil">
          {{ ringkasan.data.periode }} hari, data sampai tanggal
          {{ tanggalData(ringkasan.meta.data_sampai) }}.
        </p>

        <template v-if="ringkasan.meta.kecukupan !== 'kosong'">
          <dl>
            <div v-for="[nama, nilai] in angkaPeriode" :key="nama">
              <dt>{{ nama }}</dt>
              <dd class="wide">{{ nilai }}</dd>
            </div>
            <div v-if="ringkasan.data.sub_total">
              <dt>Total subscriber</dt>
              <dd class="wide">{{ angka(ringkasan.data.sub_total.nilai) }}</dd>
            </div>
          </dl>
          <p v-if="ringkasan.data.sub_total" class="kecil">
            Total subscriber diambil {{ tanggalData(ringkasan.data.sub_total.tanggal) }}.
          </p>
          <p v-if="!ringkasan.data.agregat">Angka periode ini belum terambil.</p>
        </template>

        <p v-if="ringkasan.meta.kecukupan === 'kosong'">
          {{
            dipilih?.direkam_pada
              ? 'Belum ada angka harian dari YouTube.'
              : 'Angka kanal belum pernah direkam.'
          }}
        </p>
        <template v-else>
          <p v-if="ringkasan.meta.kecukupan === 'tipis'" role="note">
            Data masih tipis: hari pertama yang punya penayangan lebih baru dari awal periode, jadi
            angka belum mencakup {{ ringkasan.data.periode }} hari penuh.
          </p>
          <template v-if="grafik">
            <div class="seg" role="group" aria-label="Angka yang digambar">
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
            <GrafikHarian
              :judul="seri === 'views' ? 'Penayangan harian' : 'Waktu tonton harian (menit)'"
              :tanggal="grafik.tanggal"
              :nilai="seri === 'views' ? grafik.views : grafik.menit"
              :format="seri === 'views' ? undefined : menitDanJam"
              :terbit="hariTerbit"
            />
            <ol v-if="daftarTerbit.length" class="bendera" aria-label="Hari terbit">
              <li v-for="(r, i) in daftarTerbit" :key="r.tanggal">
                <b>{{ i + 1 }}</b> {{ tanggalPendek(r.tanggal) }}: {{ r.judul }}
              </li>
            </ol>
            <p class="kecil">
              Batang bernomor: hari ada episode terbit. Tanda "-": YouTube tidak memberi angka.
              Tanggal grafik mengikuti waktu Pasifik.
              <template v-if="(data.terbaru.isi?.data.total_halaman ?? 0) > 1">
                Hanya 25 video terbaru yang ditandai.
              </template>
            </p>
          </template>
        </template>
      </div>
    </section>

    <section class="wadah-video" aria-labelledby="judul-video" :aria-busy="data.video.memuat">
      <h2 id="judul-video">Video</h2>
      <p v-if="dipilih?.video_gagal">
        Sebagian data per video gagal diambil pada rekaman terakhir.
      </p>
      <KeadaanMemuat v-if="data.video.memuat">Memuat video...</KeadaanMemuat>
      <KotakGagal
        v-if="data.video.galat"
        judul="Video gagal dimuat"
        :pesan="data.video.galat"
        aksi="ulang-video"
        @ulang="data.muatVideo"
      />

      <label class="urut">
        Urutkan (terbesar atau terbaru dulu)
        <select
          name="urut"
          :value="data.urut"
          @change="data.pilihUrut(($event.target as HTMLSelectElement).value as UrutVideo)"
        >
          <option v-for="(nama, kunci) in URUT" :key="kunci" :value="kunci">{{ nama }}</option>
        </select>
      </label>

      <div v-if="video" :class="{ basi: data.video.memuat }">
        <p v-if="video.meta.data_sampai" class="kecil">
          Angka {{ video.data.periode }} hari, data sampai tanggal
          {{ tanggalData(video.meta.data_sampai) }}.
        </p>
        <p v-else class="kecil">Belum ada tanggal data.</p>

        <KotakKeadaan v-if="video.meta.kecukupan === 'kosong'" judul="Belum ada video." />
        <template v-else>
          <p v-if="video.meta.kecukupan === 'tipis'" role="note">Data video masih tipis.</p>
          <!-- Bisa difokus agar tabel lebar dapat digeser dengan papan ketik. -->
          <div class="gulir" tabindex="0" role="region" aria-labelledby="judul-video">
            <table role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">Video</th>
                  <th
                    v-for="[nama, kunci] in KOLOM"
                    :key="nama"
                    scope="col"
                    role="columnheader"
                    :aria-sort="data.urut === kunci ? 'descending' : undefined"
                  >
                    <button
                      v-if="kunci"
                      type="button"
                      :data-urut="kunci"
                      @click="data.pilihUrut(kunci)"
                    >
                      {{ nama }}<span v-if="data.urut === kunci" aria-hidden="true">↓</span>
                    </button>
                    <template v-else>{{ nama }}</template>
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                <tr v-for="v in video.data.items" :key="v.id" role="row">
                  <th scope="row" role="rowheader">{{ v.judul ?? '-' }}</th>
                  <td role="cell" data-label="Terbit">{{ terbit(v.terbit_pada) }}</td>
                  <td role="cell" data-label="Durasi">{{ durasi(v.durasi) }}</td>
                  <td role="cell" data-label="Penayangan">{{ angka(v.views) }}</td>
                  <td role="cell" data-label="Waktu tonton">{{ jamMenit(v.menit_ditonton) }}</td>
                  <td role="cell" data-label="Subscriber didapat">{{ angka(v.sub_masuk) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="kecil">
            "-" berarti tidak ada angka dari YouTube (tanpa tayangan, atau di luar 200 video dengan
            tayangan terbanyak); urutan menurut angka hanya akurat di antara 200 itu.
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
            <span>
              Halaman {{ video.data.halaman }} dari {{ video.data.total_halaman }} ({{
                angka(video.data.total)
              }}
              video)
            </span>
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
  </div>
</template>

<style scoped>
section + section {
  margin-top: 28px;
}
.basi {
  opacity: 0.5;
}
dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: 20px;
  margin: 0.75rem 0;
}
dl > div {
  display: flex;
  flex-direction: column-reverse;
  justify-content: flex-end;
  border-left: 2px solid var(--ink);
  padding-left: 14px;
}
dt {
  color: var(--mut);
}
dd {
  margin: 0;
  font-size: clamp(22px, 2.6vw, 34px);
  white-space: nowrap;
}
.bendera {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  list-style: none;
  padding: 0;
  margin: 0.25rem 0;
}

.wadah-video {
  container-type: inline-size;
}
.gulir {
  overflow-x: auto;
}
table {
  background: transparent;
  border: 0;
}
th,
td {
  border-top: 0;
  border-bottom: 1px solid var(--hair);
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  font-weight: normal;
  padding: 0.6rem 0.4rem;
}
th:first-child {
  text-align: left;
  padding-left: 0;
  white-space: normal;
  min-width: 11rem;
}
thead th,
tbody th {
  font-weight: 600;
}
thead button {
  border: 0;
  padding: 0;
  font-weight: inherit;
}
thead [aria-sort] {
  color: var(--ink);
  font-weight: 800;
}
.urut {
  display: none;
}
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  margin-top: 0.75rem;
}

/* Ruang sempit: tiap video jadi satu kartu, urutan dipilih lewat daftar. */
@container (max-width: 46rem) {
  .urut {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-weight: 600;
  }
  table,
  tbody,
  tr,
  th,
  td {
    display: block;
  }
  thead {
    display: none;
  }
  tbody tr {
    border-bottom: 1px solid var(--hair);
    padding: 0.8rem 0;
  }
  tbody th {
    min-width: 0;
    border: 0;
    padding: 0 0 0.2rem;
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
    color: var(--mut);
    text-align: left;
  }
}
</style>
