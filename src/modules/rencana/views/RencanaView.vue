<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import { rentangTanggal, tanggalData } from '../../../global/format'
import { hariIniDi, tambahHari } from '../../../global/jadwal'
import { useAkunStore } from '../../akun/stores/akun'
import { useRencanaStore } from '../stores/rencana'

const toko = useRencanaStore()
const akun = useAkunStore()
const judulHalaman = useTemplateRef<HTMLElement>('judulHalaman')

const data = computed(() => toko.keadaan.isi?.data)
const rencana = computed(() => data.value?.rencana)
const disetujui = computed(() => rencana.value?.status === 'disetujui')
const akhir = computed(() => (data.value ? tambahHari(data.value.minggu, 6) : ''))

/** Tanggal paling awal yang boleh dipilih: Senin minggu itu, atau hari ini bila sudah lewat. */
const palingAwal = computed(() => {
  const hariIni = hariIniDi(akun.pengguna?.zona_waktu)
  const senin = data.value?.minggu ?? ''
  return hariIni > senin ? hariIni : senin
})

const tanggalSah = (tanggal: string) => tanggal >= palingAwal.value && tanggal <= akhir.value
const bisaSetuju = computed(
  () => toko.draf.length > 0 && toko.draf.every((b) => b.judul.trim() && tanggalSah(b.tanggal)),
)

const namaHari = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'UTC' }) : '-'
const angkaHari = (iso: string) => (iso ? Number(iso.slice(8)) : '')
const namaAsal = (asal: 'ide' | 'baru') => (asal === 'ide' ? 'Dari bank ide' : 'Usul baru')

function buang(kunci: number) {
  toko.buang(kunci)
  // Tombol yang ditekan ikut hilang; fokus dipindah agar tidak kembali ke awal halaman.
  judulHalaman.value?.focus()
}

onMounted(toko.muat)
</script>

<template>
  <main>
    <h1 ref="judulHalaman" tabindex="-1">Rencana minggu depan</h1>
    <p v-if="data" class="redup">
      {{ rentangTanggal(data.minggu, akhir)
      }}{{ disetujui ? '.' : '. Ubah atau buang dulu, baru setujui.' }}
    </p>
    <p role="note">
      Untuk membuat usul, judul dan catatan ide aktif, judul episode di kalender, dan target Anda
      dikirim ke Claude (Anthropic). Angka YouTube tidak dikirim.
    </p>

    <p v-if="toko.galat" role="alert">{{ toko.galat }}</p>
    <p v-if="toko.keadaan.memuat" role="status">Memuat rencana...</p>
    <KotakKeadaan v-if="toko.keadaan.galat" nada="gagal" judul="Rencana gagal dimuat">
      <p role="alert">{{ toko.keadaan.galat }}</p>
      <template #aksi>
        <button type="button" class="btn" data-aksi="ulang" @click="toko.muat">Coba lagi</button>
      </template>
    </KotakKeadaan>

    <div v-if="data" :aria-busy="toko.mengirim !== null || toko.keadaan.memuat">
      <p v-if="disetujui" role="status">
        Sudah disetujui dan masuk jadwal.
        <RouterLink to="/kalender">Lihat jadwal</RouterLink>
      </p>
      <KotakKeadaan v-else-if="!rencana" judul="Belum ada usul untuk minggu ini." />
      <KotakKeadaan
        v-else-if="!rencana.usulan.length"
        judul="Percobaan sebelumnya belum menghasilkan usul."
      />
      <KotakKeadaan v-else-if="!toko.draf.length" judul="Semua usul dibuang." />

      <template v-if="disetujui">
        <ul class="usulan">
          <li v-for="(u, i) in rencana?.usulan" :key="i">
            <div class="hari">
              <span class="mono redup">{{ namaHari(u.tanggal) }}</span>
              <span class="wide besar">{{ angkaHari(u.tanggal) }}</span>
            </div>
            <div class="isi">
              <span class="tag" :class="u.asal === 'ide' ? 'ink' : 'lime'">
                {{ namaAsal(u.asal) }}
              </span>
              <h2>{{ u.judul }}</h2>
              <p>{{ tanggalData(u.tanggal) }}</p>
              <p v-if="u.alasan" class="alasan"><b>Kenapa:</b> {{ u.alasan }}</p>
            </div>
          </li>
        </ul>
      </template>

      <form
        v-else-if="toko.draf.length"
        id="form-rencana"
        @submit.prevent="bisaSetuju && toko.setujui()"
      >
        <ul class="usulan">
          <li v-for="(b, i) in toko.draf" :key="b.kunci" data-usul>
            <div class="hari" aria-hidden="true">
              <span class="mono redup">{{ namaHari(b.tanggal) }}</span>
              <span class="wide besar">{{ angkaHari(b.tanggal) }}</span>
            </div>
            <fieldset class="isi" :disabled="toko.mengirim !== null">
              <legend class="sr">Usul {{ i + 1 }}</legend>
              <span class="tag" :class="b.asal === 'ide' ? 'ink' : 'lime'">
                {{ namaAsal(b.asal) }}
              </span>
              <label class="bidang">
                Judul
                <input v-model="b.judul" type="text" name="judul" maxlength="200" required />
              </label>
              <label class="bidang">
                Tanggal
                <input
                  v-model="b.tanggal"
                  type="date"
                  name="tanggal"
                  :min="palingAwal"
                  :max="akhir"
                  required
                />
              </label>
              <p v-if="b.alasan" class="alasan"><b>Kenapa:</b> {{ b.alasan }}</p>
              <button
                type="button"
                class="btn thin"
                data-aksi="buang"
                :aria-label="`Buang usul ${i + 1}`"
                @click="buang(b.kunci)"
              >
                <span aria-hidden="true">✕</span> Buang
              </button>
            </fieldset>
          </li>
        </ul>
        <p v-if="!bisaSetuju">
          Tiap usul perlu judul dan tanggal antara {{ tanggalData(palingAwal) }} dan
          {{ tanggalData(akhir) }}.
        </p>
      </form>

      <p v-if="toko.mengirim === 'buat'" role="status">
        Sedang memproses usul. Bisa memakan puluhan detik...
      </p>
      <p v-else-if="toko.mengirim === 'setujui'" role="status">Memasukkan ke kalender...</p>

      <div v-if="!disetujui" class="kaki">
        <div class="redup">
          <p v-if="!data.tersedia">Fitur usul belum tersedia karena layanan AI belum diatur.</p>
          <p v-else>
            Kesempatan menyusun usul untuk minggu ini tinggal {{ data.sisa_buat }}.
            <template v-if="toko.draf.length && data.sisa_buat">
              Susun ulang menimpa daftar di atas, termasuk ubahan Anda.
            </template>
          </p>
        </div>
        <div class="tombol">
          <button
            type="button"
            class="btn thin"
            data-aksi="usulkan"
            :disabled="toko.mengirim !== null || !data.tersedia || data.sisa_buat < 1"
            @click="toko.buat"
          >
            {{ rencana ? 'Susun ulang' : 'Susun rencana minggu depan' }}
          </button>
          <button
            v-if="toko.draf.length"
            type="submit"
            form="form-rencana"
            class="btn"
            data-aksi="setujui"
            :disabled="toko.mengirim !== null || !bisaSetuju"
          >
            Setujui, masukkan {{ toko.draf.length }} episode
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
main {
  max-width: 960px;
}
.redup {
  color: var(--mut);
}
.usulan {
  list-style: none;
  padding: 0;
  margin: 1.5rem 0;
}
.usulan li {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 14px 28px;
  padding: 20px 0;
  border-top: 2px solid var(--ink);
}
.hari {
  display: flex;
  flex-direction: column;
  width: 110px;
}
.besar {
  font-size: 56px;
  line-height: 1;
}
.isi {
  display: flex;
  flex: 1 1 300px;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  overflow-wrap: anywhere;
}
.isi h2,
.isi p {
  margin: 0;
}
.isi .bidang {
  align-self: stretch;
  margin: 0;
}
.alasan {
  white-space: pre-wrap;
}
.kaki {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  padding-top: 18px;
  border-top: 2px solid var(--ink);
}
.tombol {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}
</style>
