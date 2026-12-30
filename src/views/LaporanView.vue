<script setup lang="ts">
import { onMounted } from 'vue'
import type { Laporan } from '../api/klien'
import NavHalaman from '../components/NavHalaman.vue'
import { angka, tanggalData, waktuTonton, waktuZona } from '../format'
import { useAkunStore } from '../stores/akun'
import { useKanalStore } from '../stores/kanal'
import { useLaporanStore } from '../stores/laporan'

const data = useLaporanStore()
const kanal = useKanalStore()
const akun = useAkunStore()

// Dua minggu hanya disandingkan: tanpa selisih, persentase, atau panah.
const baris = (l: Laporan) =>
  (
    [
      ['Penayangan', 'views', angka],
      ['Waktu tonton', 'menit_ditonton', waktuTonton],
      ['Subscriber didapat', 'sub_masuk', angka],
      ['Subscriber hilang', 'sub_keluar', angka],
    ] as const
  ).map(([nama, kunci, format]) => [
    nama,
    format(l.minggu_ini[kunci]),
    format(l.minggu_lalu?.[kunci]),
  ])

const namaKanal = (id: number) =>
  kanal.keadaan.jenis === 'berhasil'
    ? kanal.keadaan.daftar.find((k) => k.id === id)?.judul
    : undefined

onMounted(() => Promise.all([data.buka(), kanal.muat()]))
</script>

<template>
  <main :aria-busy="data.daftar.memuat">
    <h1>Laporan mingguan</h1>
    <p v-if="data.daftar.memuat" role="status">Memuat laporan...</p>
    <template v-if="data.daftar.galat">
      <p role="alert">{{ data.daftar.galat }}</p>
      <button type="button" data-aksi="ulang" @click="data.muat">Coba lagi</button>
    </template>

    <template v-if="data.daftar.isi">
      <p v-if="data.daftar.isi.meta.kecukupan === 'kosong'">Belum ada laporan.</p>
      <template v-else>
        <p v-if="data.daftar.isi.meta.data_sampai">
          Laporan terbaru memuat data sampai tanggal
          {{ tanggalData(data.daftar.isi.meta.data_sampai) }}.
        </p>
        <p v-if="data.daftar.isi.meta.kecukupan === 'tipis'" role="note">Data masih tipis.</p>

        <article v-for="l in data.daftar.isi.data.items" :key="l.id">
          <h2>{{ tanggalData(l.minggu) }} sampai {{ tanggalData(l.sampai) }}</h2>
          <p v-if="namaKanal(l.kanal_id)">Kanal {{ namaKanal(l.kanal_id) }}</p>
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
                <td>{{ ini }}</td>
                <td>{{ lalu }}</td>
              </tr>
            </tbody>
          </table>

          <h3>Video terbit</h3>
          <ul v-if="l.video_terbit.length">
            <li v-for="v in l.video_terbit" :key="v.id">
              {{ v.judul ?? '-' }} ({{
                v.terbit_pada ? waktuZona(v.terbit_pada, akun.pengguna?.zona_waktu, false) : '-'
              }})
            </li>
          </ul>
          <p v-else>Tidak ada video yang terbit pada minggu ini.</p>

          <template v-if="l.narasi !== null">
            <h3>Catatan</h3>
            <p class="narasi">{{ l.narasi }}</p>
            <p v-if="l.narasi_dari_ai"><small>Ditulis AI</small></p>
          </template>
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
  </main>
</template>

<style scoped>
main {
  max-width: 40rem;
}
article {
  border-bottom: 1px solid #e7e7e7;
  margin-bottom: 1rem;
  overflow-wrap: anywhere;
}
table {
  border-collapse: collapse;
  width: 100%;
}
th,
td {
  padding: 0.4rem;
  text-align: right;
}
th:first-child {
  text-align: left;
}
.narasi {
  white-space: pre-line;
}
</style>
