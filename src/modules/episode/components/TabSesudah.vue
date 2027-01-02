<script setup lang="ts">
// Tab Sesudah terbit: video YouTube, angka hari ke-1 dan ke-7, lalu klip dan bagikan.
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import GambarVideo from '../../../global/components/GambarVideo.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import { computed } from 'vue'
import { angka, jamMenit, tanggalData, waktuZona } from '../../../global/format'
import { tanggalPendek } from '../../../global/jadwal'
import { modulAktif } from '../../../global/app'
import { useAkunStore } from '../../akun/stores/akun'
import { useEpisodeStore } from '../stores/episode'
import { useKalenderStore } from '../../rencana/stores/kalender'
import NavHalaman from '../../../global/components/NavHalaman.vue'

const BARIS = [
  ['views', 'Penayangan'],
  ['menit_ditonton', 'Waktu tonton'],
  ['sub_masuk', 'Subscriber didapat'],
] as const

const data = useEpisodeStore()
const akun = useAkunStore()
const kalender = useKalenderStore()
// Daftar video berasal dari endpoint modul Dashboard.
const bisaPilih = modulAktif('dashboard')

async function pilihVideo(video_id: string | null) {
  const id = data.item?.id
  if (id === undefined) return
  if (await data.jalankan(() => kalender.ubah(id, { video_id }))) data.memilih = false
}

const hari = computed(() => [
  { nama: 'Hari ke-1', isi: data.angka.isi?.data.hari1 ?? null },
  { nama: 'Hari ke-7', isi: data.angka.isi?.data.hari7 ?? null },
])
const judulVideo = (judul: string | null) => judul ?? 'Video tanpa judul'
// Daftar pilihan juga memuat nama kanal dan judul video dari YouTube.
const adaDataYoutube = computed(
  () => !!data.angka.isi?.data.video || (data.memilih && !!data.kanal.isi?.data.length),
)
</script>

<template>
  <section v-if="data.item" class="sesudah" aria-labelledby="judul-sesudah">
    <h2 id="judul-sesudah" class="sr">Sesudah terbit</h2>
    <p v-if="data.item.status !== 'terbit'">
      Episode ini belum terbit. Sesudah ditandai terbit, di sini tampil video dan angkanya.
    </p>
    <template v-else>
      <KeadaanMemuat v-if="data.angka.memuat">Memuat angka...</KeadaanMemuat>
      <KotakGagal
        v-if="data.angka.galat"
        judul="Angka gagal dimuat"
        :pesan="data.angka.galat"
        aksi="ulang-angka"
        @ulang="data.muatAngka"
      />

      <template v-if="data.angka.isi">
        <p v-if="!data.angka.isi.data.video">Belum ada video dipilih.</p>
        <div v-else class="video terpilih">
          <GambarVideo
            :thumbnail="data.angka.isi.data.video.thumbnail"
            :tautan="data.angka.isi.data.video.tautan"
            :judul="data.angka.isi.data.video.judul"
          />
          <p>
            Video: <b>{{ judulVideo(data.angka.isi.data.video.judul) }}</b>
          </p>
        </div>
      </template>

      <div v-if="!data.memilih" class="baris">
        <p v-if="!bisaPilih">Memilih video sedang tidak tersedia.</p>
        <button
          v-else
          type="button"
          class="btn"
          data-aksi="pilih-video"
          :disabled="data.sibuk"
          @click="data.bukaPilihan"
        >
          {{ data.item.video_id === null ? 'Pilih video' : 'Ganti video' }}
        </button>
        <button
          v-if="data.item.video_id !== null"
          type="button"
          class="btn thin"
          data-aksi="lepas-video"
          :disabled="data.sibuk"
          @click="pilihVideo(null)"
        >
          Lepas video
        </button>
      </div>
      <div v-else class="lembar">
        <h3>Pilih video YouTube</h3>
        <button type="button" data-aksi="tutup-video" @click="data.memilih = false">
          Batal memilih
        </button>
        <KeadaanMemuat v-if="data.kanal.memuat">Memuat kanal...</KeadaanMemuat>
        <KotakGagal
          v-if="data.kanal.galat"
          judul="Kanal gagal dimuat"
          :pesan="data.kanal.galat"
          aksi="ulang-kanal"
          @ulang="data.bukaPilihan"
        />
        <template v-if="data.kanal.isi">
          <p v-if="!data.kanal.isi.data.length">
            Belum ada kanal. <RouterLink to="/kanal?tab=sambungan">Sambungkan kanal</RouterLink>
          </p>
          <label v-else-if="data.kanal.isi.data.length > 1" class="bidang">
            Kanal
            <select
              name="kanal"
              :value="data.kanalId"
              @change="data.pilihKanal(($event.target as HTMLSelectElement).value)"
            >
              <option v-for="k in data.kanal.isi.data" :key="k.id" :value="k.id">
                {{ k.judul ?? 'Kanal tanpa judul' }}
              </option>
            </select>
          </label>
        </template>

        <template v-if="data.kanalId !== null">
          <KeadaanMemuat v-if="data.video.memuat">Memuat video...</KeadaanMemuat>
          <KotakGagal
            v-if="data.video.galat"
            judul="Video gagal dimuat"
            :pesan="data.video.galat"
            aksi="ulang-video"
            @ulang="data.muatVideo()"
          />
          <template v-if="data.video.isi">
            <p v-if="!data.video.isi.data.items.length">Belum ada video di kanal ini.</p>
            <template v-else>
              <ul>
                <li v-for="v in data.video.isi.data.items" :key="v.id">
                  <div class="video">
                    <GambarVideo :thumbnail="v.thumbnail" :tautan="v.tautan" :judul="v.judul" />
                    <span>
                      {{ judulVideo(v.judul) }}
                      <small v-if="v.terbit_pada">
                        {{ waktuZona(v.terbit_pada, akun.pengguna?.zona_waktu, false) }}
                      </small>
                    </span>
                  </div>
                  <button
                    type="button"
                    data-aksi="video"
                    :aria-label="`Pilih ${judulVideo(v.judul)}`"
                    :disabled="data.sibuk"
                    @click="pilihVideo(v.id)"
                  >
                    Pilih
                  </button>
                </li>
              </ul>
              <NavHalaman
                :halaman="data.video.isi.data.halaman"
                :total-halaman="data.video.isi.data.total_halaman"
                :total="data.video.isi.data.total"
                :sibuk="data.video.memuat"
                @ke="data.muatVideo"
              />
            </template>
          </template>
        </template>
      </div>

      <template v-if="data.angka.isi?.data.video">
        <table>
          <caption>
            Angka hari itu saja, bukan jumlah sejak terbit. Tanggal mengikuti waktu Pasifik.
          </caption>
          <thead>
            <tr>
              <th scope="col">Angka</th>
              <th v-for="h in hari" :key="h.nama" scope="col">
                {{ h.nama }}
                <template v-if="h.isi"><br />{{ tanggalPendek(h.isi.tanggal) }}</template>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="[kunci, nama] in BARIS" :key="kunci">
              <th scope="row">{{ nama }}</th>
              <td v-for="h in hari" :key="h.nama" class="mono">
                {{ (kunci === 'menit_ditonton' ? jamMenit : angka)(h.isi?.[kunci]) }}
              </td>
            </tr>
          </tbody>
        </table>
        <p role="status" class="keterangan-pita">
          <template v-if="!data.angka.isi.data.hari7">Angka hari ke-7 belum ada. </template>
          {{
            data.angka.isi.meta.data_sampai
              ? `Data sampai ${tanggalData(data.angka.isi.meta.data_sampai)}.`
              : 'Belum ada data dari YouTube.'
          }}
        </p>
      </template>

      <AsalYoutube v-if="adaDataYoutube" />

      <div class="baris">
        <RouterLink :to="{ query: { tab: 'persiapan', tahap: 'klip' } }" replace class="btn">
          Kerjakan klip
        </RouterLink>
        <RouterLink
          :to="{ query: { tab: 'persiapan', tahap: 'bagikan' } }"
          replace
          class="btn thin"
        >
          Daftar periksa bagikan
        </RouterLink>
      </div>
    </template>
  </section>
</template>

<style scoped>
.sesudah {
  max-width: 900px;
  margin: 0 auto;
}
table {
  margin: 1rem 0;
  border: 0;
  background: transparent;
}
th,
td {
  padding: 12px 8px;
  border-top: 0;
  border-bottom: 1px solid var(--hair);
  text-align: right;
}
thead th {
  border-bottom: 2px solid var(--ink);
}
tr > :first-child {
  width: 40%;
  padding-left: 0;
  text-align: left;
}
tbody {
  font-size: clamp(16px, 2.4vw, 22px);
}
tbody th {
  font-weight: 600;
}
.baris {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin: 1rem 0;
}
ul {
  list-style: none;
  padding: 0;
}
li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.4rem 0;
  border-top: 1px solid var(--hair);
}
.video {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}
.video > :last-child {
  min-width: 0;
  overflow-wrap: anywhere;
}
.terpilih {
  margin: 1rem 0;
}
@media (max-width: 500px) {
  .video {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.4rem;
  }
  /* Tombol Pilih turun ke baris sendiri. */
  li .video {
    flex-basis: 100%;
  }
  .terpilih p {
    margin: 0;
  }
}
</style>
