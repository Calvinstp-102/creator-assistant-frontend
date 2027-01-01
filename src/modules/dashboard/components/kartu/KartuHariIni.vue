<script setup lang="ts">
// Tugas yang paling mendesak, daftar periksanya, dan tugas sesudahnya.
import { angka, NAMA_TAHAP } from '../../../../global/format'
import { selisihHari } from '../../../../global/jadwal'
import { pakaiData } from '../../useData'

const {
  adaEpisode,
  berikut,
  butir,
  centang,
  detail,
  draf,
  episode,
  hariIni,
  idUtama,
  jadwal,
  judulHari,
  kalimat,
  kerangka,
  kini,
  muatJadwal,
  muatTunggakan,
  namaDepan,
  siap,
  sisaButir,
  strips,
  sudahLain,
  tahapUtama,
  tandaiSelesai,
  tanggalHari,
  telat,
  tujuan,
  tunggakan,
  utama,
} = pakaiData()
</script>

<template>
  <section
    class="kartu hari"
    aria-labelledby="judul-hari"
    :aria-busy="jadwal.memuat || tunggakan.memuat"
  >
    <div>
      <h2 id="judul-hari">Hari ini</h2>
      <p class="redup" data-bagian="hari">{{ judulHari }}</p>
    </div>

    <p v-if="!siap && !jadwal.galat" role="status">Memuat jadwal...</p>
    <template v-if="jadwal.galat">
      <p role="alert">{{ jadwal.galat }}</p>
      <button type="button" data-aksi="ulang-jadwal" @click="muatJadwal">Coba lagi</button>
    </template>
    <template v-if="tunggakan.galat">
      <p role="alert">Episode yang lewat tenggat gagal dimuat. {{ tunggakan.galat }}</p>
      <button type="button" data-aksi="ulang-tunggakan" @click="muatTunggakan">Coba lagi</button>
    </template>
    <p v-if="tunggakan.isi?.data.terpotong" role="status">
      Lebih dari 50 episode lewat tenggat, hanya 50 yang diambil.
    </p>

    <template v-if="siap">
      <div>
        <p class="kalimat" data-bagian="kalimat">
          {{ namaDepan }}, {{ kalimat.awalan }}
          <span class="sorot" :class="kalimat.nada">{{ kalimat.sorot }}</span>
        </p>
        <p v-if="telat[0]" class="merah">
          Telat {{ selisihHari(telat[0].t.tanggal, hariIni) }} hari
        </p>
      </div>
      <p data-bagian="tagihan" class="redup">
        <template v-if="utama">
          <template v-if="utama.t.kunci === 'terbit'">Jadwal terbitnya</template>
          <template v-else>Tenggat {{ NAMA_TAHAP[tahapUtama!].toLowerCase() }}nya</template>
          {{ tanggalHari(utama.t.tanggal) }}.
          <template v-if="sisaButir">Tinggal {{ angka(sisaButir) }} butir.</template>
          <!-- Spasi ditulis eksplisit: Vue membuang spasi di antara dua template. -->
          <template v-if="telat.length > 1">
            {{ ' ' }}
            <RouterLink to="/kalender">
              {{ angka(telat.length - 1) }} tenggat lain juga lewat</RouterLink
            >.
          </template>
          <template v-if="telat.length && kini[0]">
            {{ ' ' }}{{ kini[0].t.nama }} “{{ kini[0].s.item.judul }}” jatuh hari ini.
          </template>
          <template v-if="kini.length > 1">
            {{ ' ' }}
            <RouterLink to="/kalender"> {{ angka(kini.length - 1) }} lagi jatuh hari ini</RouterLink
            >.
          </template>
        </template>
        <template v-else-if="!strips.length">
          Belum ada episode di sekitar hari ini.
          {{ adaEpisode ? 'Jadwalkan satu, atau mulai dari ide.' : 'Jadwalkan satu.' }}
        </template>
        <template v-else-if="!tunggakan.galat">
          Tidak ada tenggat yang lewat atau jatuh hari ini.
        </template>
      </p>

      <p v-if="episode.tahap.galat && idUtama !== undefined" role="alert">
        {{ episode.tahap.galat }}
      </p>
      <p v-if="episode.galat" role="alert">{{ episode.galat }}</p>
      <ul v-if="butir.length" class="butir">
        <li v-for="b in butir" :key="b.i">
          <button
            type="button"
            role="checkbox"
            :aria-checked="b.selesai"
            :disabled="episode.sibuk"
            @click="centang(b.i)"
          >
            <span class="kotak" aria-hidden="true">{{ b.selesai ? '✓' : '' }}</span>
            <span :class="{ coret: b.selesai }">{{ b.teks }}</span>
          </button>
        </li>
      </ul>

      <div class="aksi">
        <template v-if="utama">
          <RouterLink :to="tujuan(utama.s.item.id)" class="btn go">
            <template v-if="!adaEpisode">Buka Jadwal</template>
            <template v-else>
              {{ tahapUtama ? `Lanjutkan ${utama.t.nama.toLowerCase()}` : 'Buka episode' }}
            </template>
          </RouterLink>
          <button
            v-if="detail && !sisaButir"
            type="button"
            class="btn"
            data-aksi="tahap-selesai"
            :disabled="episode.sibuk"
            @click="tandaiSelesai"
          >
            Tandai tahap selesai
          </button>
          <RouterLink v-if="adaEpisode" :to="tujuan(utama.s.item.id)" class="btn thin">
            {{ tahapUtama ? 'Ubah tenggat' : 'Ubah jadwal' }}
          </RouterLink>
          <span v-if="sudahLain > 0" class="redup">
            {{ angka(sudahLain) }} butir lain sudah selesai
          </span>
        </template>
        <template v-else>
          <RouterLink to="/kalender" class="btn go">Buka Jadwal</RouterLink>
          <RouterLink v-if="adaEpisode" to="/ide" class="btn thin">Lihat ide</RouterLink>
        </template>
      </div>

      <div v-if="berikut" class="berikut">
        <span class="label">
          {{
            berikut.t.keadaan === 'telat'
              ? `Juga telat, tenggat ${tanggalHari(berikut.t.tanggal)}`
              : berikut.t.keadaan === 'kini'
                ? 'Sesudah itu, hari ini juga'
                : `Berikutnya, ${tanggalHari(berikut.t.tanggal)}`
          }}
        </span>
        <h3>{{ berikut.t.nama }}: {{ berikut.s.item.judul }}</h3>
        <template v-if="draf.isi">
          <p class="redup">
            <template v-if="kerangka?.bahan.tamu">Tamu: {{ kerangka.bahan.tamu }}. </template>
            {{ kerangka ? 'Kerangka sudah dibuat.' : 'Kerangka belum dibuat.' }}
          </p>
        </template>
        <RouterLink
          :to="tujuan(berikut.s.item.id, draf.isi && !kerangka ? 'kerangka' : undefined)"
          class="btn"
        >
          {{
            !adaEpisode
              ? 'Buka Jadwal'
              : draf.isi && !kerangka
                ? 'Siapkan kerangka'
                : 'Buka episode'
          }}
        </RouterLink>
      </div>
    </template>
  </section>
</template>

<style scoped>
h2,
h3,
p {
  margin: 0;
}
.redup {
  color: var(--mut);
}
.hari {
  overflow-wrap: anywhere;
}
.kalimat {
  font-size: 1.15rem;
  font-weight: 700;
}
.sorot {
  padding: 0 6px;
  border-radius: var(--sudut-tag);
  background: var(--lime);
  color: var(--di-terang);
  box-decoration-break: clone;
}
.sorot.coral {
  background: var(--coral);
  color: var(--di-coral);
}
.butir {
  margin: 0;
  padding: 0;
  list-style: none;
}
.butir button {
  justify-content: flex-start;
  gap: 10px;
  padding: 0;
  border: 0;
  border-radius: var(--sudut-kecil);
  font-weight: 400;
  text-align: left;
}
.kotak {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 2px solid var(--ink);
  border-radius: min(var(--sudut-kecil), 5px);
}
.coret {
  text-decoration: line-through;
}
.aksi {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.berikut {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--hair);
}
.berikut h3 {
  font-size: 1rem;
}
.label {
  color: var(--mut);
  font-size: 13px;
  font-weight: 600;
}
</style>
