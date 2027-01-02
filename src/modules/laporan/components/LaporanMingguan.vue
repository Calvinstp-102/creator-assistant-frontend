<script setup lang="ts">
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import GambarVideo from '../../../global/components/GambarVideo.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import NavHalaman from '../../../global/components/NavHalaman.vue'
import { rentangTanggal, tanggalData } from '../../../global/format'
import { useLaporan } from '../useLaporan'

const { data, baris, namaKanal, tanggalTerbit } = useLaporan()
</script>

<template>
  <div :aria-busy="data.daftar.memuat">
    <KeadaanMemuat v-if="data.daftar.memuat">Memuat laporan...</KeadaanMemuat>
    <KotakGagal
      v-if="data.daftar.galat"
      judul="Laporan gagal dimuat"
      :pesan="data.daftar.galat"
      @ulang="data.muat"
    />

    <template v-if="data.daftar.isi">
      <KotakKeadaan v-if="data.daftar.isi.meta.kecukupan === 'kosong'" judul="Belum ada laporan." />
      <template v-else>
        <AsalYoutube />
        <p v-if="data.daftar.isi.meta.data_sampai" class="kecil">
          Laporan terbaru memuat data sampai tanggal
          {{ tanggalData(data.daftar.isi.meta.data_sampai) }}.
        </p>
        <p v-if="data.daftar.isi.meta.kecukupan === 'tipis'" role="note">Data masih tipis.</p>

        <article v-for="l in data.daftar.isi.data.items" :key="l.id" class="laporan">
          <div>
            <h2>{{ rentangTanggal(l.minggu, l.sampai) }}</h2>
            <p v-if="namaKanal(l.kanal_id)" class="kecil">Kanal {{ namaKanal(l.kanal_id) }}</p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Angka</th>
                  <th scope="col">Minggu ini</th>
                  <th scope="col">Minggu lalu</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="[nama, ini, lalu] in baris(l)" :key="nama">
                  <th scope="row">{{ nama }}</th>
                  <td class="mono">{{ ini }}</td>
                  <td class="mono">{{ lalu }}</td>
                </tr>
              </tbody>
            </table>

            <template v-if="l.video_terbit.length">
              <h3>Video terbit</h3>
              <ul class="terbit">
                <li v-for="v in l.video_terbit" :key="v.id">
                  <GambarVideo :thumbnail="v.thumbnail" :tautan="v.tautan" :judul="v.judul" />
                  <span>
                    {{ v.judul ?? '-' }} ({{ v.terbit_pada ? tanggalTerbit(v.terbit_pada) : '-' }})
                  </span>
                </li>
              </ul>
            </template>
            <p v-else>Tidak ada video yang terbit pada minggu ini.</p>
          </div>

          <div v-if="l.narasi !== null" class="catatan">
            <span v-if="l.narasi_dari_ai" class="tag lime">Ditulis AI</span>
            <h3 v-else>Catatan</h3>
            <p class="narasi">{{ l.narasi }}</p>
            <p v-if="l.narasi_dari_ai" class="kecil">Tulisan AI ini bukan dari YouTube.</p>
          </div>
        </article>

        <NavHalaman
          :halaman="data.daftar.isi.data.halaman"
          :total-halaman="data.daftar.isi.data.total_halaman"
          :total="data.daftar.isi.data.total"
          :sibuk="data.daftar.memuat"
          @ke="data.keHalaman"
        />
      </template>
    </template>
  </div>
</template>

<style scoped>
.laporan {
  display: flex;
  align-items: flex-start;
  gap: 40px;
  padding-top: 22px;
  margin-bottom: 28px;
  border-top: var(--garis-bagian);
  overflow-wrap: anywhere;
}
.laporan > div {
  flex: 1;
  min-width: 0;
}
h2 {
  margin-top: 0;
}
table {
  background: transparent;
  border: 0;
}
th,
td {
  text-align: right;
  border-top: 0;
  border-bottom: 1px solid var(--hair);
  padding: 0.6rem 0.4rem;
}
th:first-child {
  text-align: left;
  padding-left: 0;
}
tbody th {
  font-weight: 600;
}
.terbit {
  list-style: none;
  padding: 0;
}
.terbit li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.6rem;
}
.terbit span {
  min-width: 0;
}
.catatan {
  background: var(--paper);
  border-radius: var(--sudut-kartu);
  padding: 20px;
}
.narasi {
  font-size: 1.1rem;
  white-space: pre-line;
}
@media (max-width: 700px) {
  .laporan {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }
}
@media (max-width: 500px) {
  .terbit li {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.4rem;
  }
}
</style>
