<script setup lang="ts">
// Tabel video: urutan dan halamannya diminta ke server.
import AsalYoutube from '../../../../global/components/AsalYoutube.vue'
import GambarVideo from '../../../../global/components/GambarVideo.vue'
import KeadaanMemuat from '../../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../../global/components/KotakGagal.vue'
import KotakKeadaan from '../../../../global/components/KotakKeadaan.vue'
import { angka, durasi, jamMenit, tanggalData } from '../../../../global/format'
import { type UrutVideo } from '../../api'
import { KOLOM, URUT } from '../../useAngkaKanal'
import { pakaiData } from '../../useData'

const { data, dipilih, video, terbit } = pakaiData()
</script>

<template>
  <section class="kartu video" aria-labelledby="judul-video" :aria-busy="data.video.memuat">
    <h2 id="judul-video">Video</h2>
    <p v-if="dipilih?.video_gagal">Sebagian data per video gagal diambil pada rekaman terakhir.</p>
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
                <th scope="row" role="rowheader">
                  <div class="nama-video">
                    <GambarVideo :thumbnail="v.thumbnail" :tautan="v.tautan" :judul="v.judul" />
                    <span>{{ v.judul ?? '-' }}</span>
                  </div>
                </th>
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
    <AsalYoutube />
  </section>
</template>

<style scoped>
h2,
p {
  margin: 0;
}
.video {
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
  min-width: 18rem;
}
.nama-video {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.nama-video span {
  min-width: 0;
  overflow-wrap: anywhere;
}
thead th,
tbody th {
  font-weight: 600;
}
thead button {
  border: 0;
  padding: 0;
  font-weight: inherit;
  text-align: right;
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

/* Ruang sedang: tetap tabel, kepala kolom boleh dua baris. */
@container (max-width: 50rem) {
  th,
  td {
    padding-inline: 0.3rem;
  }
  thead th {
    white-space: normal;
  }
  th:first-child {
    min-width: 9rem;
  }
  /* Kolom tidak cukup lebar untuk gambar dan judul berdampingan. */
  .nama-video {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.4rem;
  }
}
/* Ruang sempit: tiap video jadi satu kartu, urutan dipilih lewat daftar. */
@container (max-width: 40rem) {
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
