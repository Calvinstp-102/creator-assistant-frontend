<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { tanggalData } from '../format'
import { useAkunStore } from '../stores/akun'
import { useRencanaStore } from '../stores/rencana'

const toko = useRencanaStore()
const akun = useAkunStore()
const judulDaftar = useTemplateRef<HTMLElement>('judulDaftar')

const data = computed(() => toko.keadaan.isi?.data)
const rencana = computed(() => data.value?.rencana)
const disetujui = computed(() => rencana.value?.status === 'disetujui')

const tambahHari = (iso: string, n: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

const akhir = computed(() => (data.value ? tambahHari(data.value.minggu, 6) : ''))

/** Tanggal paling awal yang boleh dipilih: Senin minggu itu, atau hari ini bila sudah lewat. */
const paling_awal = computed(() => {
  const hariIni = new Intl.DateTimeFormat('en-CA', {
    timeZone: akun.pengguna?.zona_waktu ?? 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const senin = data.value?.minggu ?? ''
  return hariIni > senin ? hariIni : senin
})

const tanggalSah = (tanggal: string) => tanggal >= paling_awal.value && tanggal <= akhir.value
const bisaSetuju = computed(
  () => toko.draf.length > 0 && toko.draf.every((b) => b.judul.trim() && tanggalSah(b.tanggal)),
)

function buang(kunci: number) {
  toko.buang(kunci)
  // Tombol yang ditekan ikut hilang; fokus dipindah agar tidak kembali ke awal halaman.
  judulDaftar.value?.focus()
}

onMounted(toko.muat)
</script>

<template>
  <main>
    <h1>Rencana</h1>
    <p>
      <small
        >Untuk membuat usul, judul dan catatan ide aktif, judul episode di kalender, dan target Anda
        dikirim ke Claude (Anthropic). Angka YouTube tidak dikirim.</small
      >
    </p>

    <p v-if="toko.galat" role="alert">{{ toko.galat }}</p>
    <p v-if="toko.keadaan.memuat" role="status">Memuat rencana...</p>
    <template v-if="toko.keadaan.galat">
      <p role="alert">{{ toko.keadaan.galat }}</p>
      <button type="button" data-aksi="ulang" @click="toko.muat">Coba lagi</button>
    </template>

    <section
      v-if="data"
      aria-labelledby="judul-minggu"
      :aria-busy="toko.mengirim !== null || toko.keadaan.memuat"
    >
      <h2 id="judul-minggu" ref="judulDaftar" tabindex="-1">
        Minggu {{ tanggalData(data.minggu) }} s.d. {{ tanggalData(akhir) }}
      </h2>

      <p v-if="disetujui" role="status">
        Sudah disetujui dan masuk kalender.
        <RouterLink to="/kalender">Buka kalender</RouterLink>
      </p>
      <p v-else-if="!rencana">Belum ada usul untuk minggu ini.</p>
      <p v-else-if="!rencana.usulan.length">Percobaan sebelumnya belum menghasilkan usul.</p>
      <p v-else-if="!toko.draf.length">Semua usul dibuang.</p>

      <template v-if="disetujui">
        <ul class="daftar-kartu">
          <li v-for="(u, i) in rencana?.usulan" :key="i" class="kartu">
            <h3>{{ u.judul }}</h3>
            <p>
              {{ tanggalData(u.tanggal) }} &middot;
              {{ u.asal === 'ide' ? 'dari bank ide' : 'usul baru' }}
            </p>
            <p v-if="u.alasan" class="alasan">{{ u.alasan }}</p>
          </li>
        </ul>
      </template>

      <form v-else-if="toko.draf.length" @submit.prevent="bisaSetuju && toko.setujui()">
        <ul class="daftar-kartu">
          <li v-for="(b, i) in toko.draf" :key="b.kunci" class="kartu" data-usul>
            <fieldset :disabled="toko.mengirim !== null">
              <legend>
                Usul {{ i + 1 }}: {{ b.asal === 'ide' ? 'dari bank ide' : 'usul baru' }}
              </legend>
              <label
                >Tanggal
                <input
                  v-model="b.tanggal"
                  type="date"
                  name="tanggal"
                  :min="paling_awal"
                  :max="akhir"
                  required
              /></label>
              <label
                >Judul <input v-model="b.judul" type="text" name="judul" maxlength="200" required
              /></label>
              <p v-if="b.alasan" class="alasan">{{ b.alasan }}</p>
              <button
                type="button"
                data-aksi="buang"
                :aria-label="`Buang usul ${i + 1}`"
                @click="buang(b.kunci)"
              >
                Buang
              </button>
            </fieldset>
          </li>
        </ul>
        <p v-if="!bisaSetuju">
          Tiap usul perlu judul dan tanggal antara {{ tanggalData(paling_awal) }} dan
          {{ tanggalData(akhir) }}.
        </p>
        <button type="submit" data-aksi="setujui" :disabled="toko.mengirim !== null || !bisaSetuju">
          Setujui
        </button>
      </form>

      <p v-if="toko.mengirim === 'buat'" role="status">
        Sedang memproses usul. Bisa memakan puluhan detik...
      </p>
      <p v-else-if="toko.mengirim === 'setujui'" role="status">Memasukkan ke kalender...</p>

      <template v-if="!disetujui">
        <p v-if="!data.tersedia">Fitur usul belum tersedia karena layanan AI belum diatur.</p>
        <p v-else>
          Sisa kesempatan membuat usul untuk minggu ini: {{ data.sisa_buat }}.
          <template v-if="toko.draf.length && data.sisa_buat">
            Usul baru menimpa daftar di atas, termasuk ubahan Anda.
          </template>
        </p>
        <button
          type="button"
          data-aksi="usulkan"
          :disabled="toko.mengirim !== null || !data.tersedia || data.sisa_buat < 1"
          @click="toko.buat"
        >
          {{ rencana ? 'Usulkan lagi' : 'Usulkan minggu depan' }}
        </button>
      </template>
    </section>
  </main>
</template>

<style scoped>
main {
  max-width: 48rem;
}
h3 {
  margin: 0;
}
fieldset {
  min-width: 0;
  border: 0;
  margin: 0;
  padding: 0;
}
legend {
  font: 600 1rem var(--sempit);
  padding: 0;
  margin-bottom: 0.4rem;
}
label {
  display: flex;
  flex-direction: column;
  margin-bottom: 0.5rem;
}
.alasan {
  white-space: pre-wrap;
}
</style>
