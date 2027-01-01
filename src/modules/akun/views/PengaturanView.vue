<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { pesanGalat } from '../../../global/api'
import { type Pengaturan } from '../api'
import { modulAktif } from '../../../global/app'
import BagianAkun from '../components/BagianAkun.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import { usePengaturanStore } from '../stores/pengaturan'
import {
  desain,
  DESAIN,
  pilihDesain,
  pilihTema,
  tema,
  TEMA,
  type Desain,
  type Tema,
} from '../../../global/tema'

// Isian milik modul yang mati disembunyikan; nilainya tetap ikut terkirim saat Simpan.
const adaLaporan = modulAktif('laporan')
/** Pengingat, target, dan momen dikerjakan modul Rencana. */
const adaRencana = modulAktif('rencana')

const SAKELAR = (
  [
    ['email_laporan', 'Email laporan mingguan', '', adaLaporan],
    [
      'email_pengingat',
      'Email pengingat harian',
      'Jadwal, persiapan, ide, momen, target, tonggak',
      adaRencana,
    ],
    ['email_kanal_terputus', 'Email bila kanal terputus', '', true],
  ] as const
).filter(([, , , aktif]) => aktif)

const PERIODE = [
  ['minggu', 'Per minggu'],
  ['bulan', 'Per bulan'],
] as const

const toko = usePengaturanStore()
const form = ref<Pengaturan>()
const mengirim = ref(false)
const tersimpan = ref(false)
const galat = ref('')

watch(
  () => toko.data.isi,
  (isi) => (form.value = isi ? { ...isi.data } : undefined),
)

function pakaiTarget(isi: Pengaturan, peristiwa: Event) {
  isi.target_jumlah = (peristiwa.target as HTMLInputElement).checked ? 1 : null
}

function pilihPeriode(isi: Pengaturan, periode: Pengaturan['target_periode']) {
  isi.target_periode = periode
  tersimpan.value = false
}

async function simpan(isi: Pengaturan) {
  mengirim.value = true
  tersimpan.value = false
  galat.value = ''
  // Isian angka yang dikosongkan bernilai '', sedangkan kontrak memakai null (target mati).
  const target_jumlah = typeof isi.target_jumlah === 'number' ? isi.target_jumlah : null
  await toko.simpan({ ...isi, target_jumlah }).then(
    () => (tersimpan.value = true),
    (e: unknown) => (galat.value = pesanGalat(e)),
  )
  mengirim.value = false
}

onMounted(toko.buka)
</script>

<template>
  <main :aria-busy="toko.data.memuat">
    <h1>Pengaturan dan akun</h1>

    <section class="bagian" aria-labelledby="judul-tema">
      <h2 id="judul-tema">Tema</h2>
      <div class="isian">
        <h3 id="judul-desain">Desain</h3>
        <div class="desain" role="group" aria-labelledby="judul-desain">
          <button
            v-for="(nama, kunci) in DESAIN"
            :key="kunci"
            type="button"
            :data-desain-pilih="kunci"
            :aria-pressed="desain === kunci"
            @click="pilihDesain(kunci as Desain)"
          >
            <span class="contoh" :data-desain="kunci" aria-hidden="true">
              <i></i><i></i><i></i>
            </span>
            {{ nama }}
          </button>
        </div>
        <h3 id="judul-mode">Mode</h3>
        <div class="seg" role="group" aria-labelledby="judul-mode">
          <button
            v-for="(nama, kunci) in TEMA"
            :key="kunci"
            type="button"
            :data-tema-pilih="kunci"
            :aria-pressed="tema === kunci"
            @click="pilihTema(kunci as Tema)"
          >
            {{ nama }}
          </button>
        </div>
      </div>
    </section>

    <KeadaanMemuat v-if="toko.data.memuat">Memuat pengaturan...</KeadaanMemuat>
    <KotakGagal
      v-if="toko.data.galat"
      judul="Pengaturan gagal dimuat"
      :pesan="toko.data.galat"
      @ulang="toko.muat"
    />

    <form v-if="form" @submit.prevent="simpan(form)" @input="tersimpan = false">
      <section class="bagian" aria-labelledby="judul-pengingat">
        <h2 id="judul-pengingat">Pengingat</h2>
        <div class="isian">
          <label v-if="adaRencana" class="bidang">
            Ingatkan bila tidak mengunggah selama (hari)
            <input
              v-model.number="form.hari_tanpa_upload"
              name="hari_tanpa_upload"
              type="number"
              min="1"
              max="365"
              step="1"
              required
            />
          </label>
          <label v-for="[kunci, nama, ket] in SAKELAR" :key="kunci" class="sakelar">
            <span>
              <b>{{ nama }}</b>
              <small v-if="ket">{{ ket }}</small>
            </span>
            <span class="keadaan-sakelar" aria-hidden="true">
              {{ form[kunci] ? 'Nyala' : 'Mati' }}
            </span>
            <input v-model="form[kunci]" :name="kunci" type="checkbox" role="switch" />
          </label>
          <p v-if="adaLaporan">Notifikasi di aplikasi tetap muncul walau emailnya dimatikan.</p>
        </div>
      </section>

      <section v-if="adaRencana" class="bagian" aria-labelledby="judul-target">
        <h2 id="judul-target">Target terbit</h2>
        <div class="isian">
          <label class="sakelar">
            <span><b>Pakai target</b></span>
            <span class="keadaan-sakelar" aria-hidden="true">
              {{ typeof form.target_jumlah === 'number' ? 'Nyala' : 'Mati' }}
            </span>
            <input
              :checked="typeof form.target_jumlah === 'number'"
              name="pakai_target"
              type="checkbox"
              role="switch"
              @change="pakaiTarget(form, $event)"
            />
          </label>
          <div class="target">
            <label class="bidang">
              Jumlah episode (1-31)
              <input
                v-model.number="form.target_jumlah"
                name="target_jumlah"
                type="number"
                min="1"
                max="31"
                step="1"
                aria-describedby="bantuan-target"
              />
            </label>
            <div class="seg" role="group" aria-label="Periode target">
              <button
                v-for="[nilai, nama] in PERIODE"
                :key="nilai"
                type="button"
                :data-periode="nilai"
                :aria-pressed="form.target_periode === nilai"
                @click="pilihPeriode(form, nilai)"
              >
                {{ nama }}
              </button>
            </div>
          </div>
          <p id="bantuan-target">
            Kosongkan jumlah untuk mematikan target. Minggu dihitung Senin sampai Minggu.
          </p>
        </div>
      </section>

      <section v-if="adaRencana" class="bagian" aria-labelledby="judul-momen">
        <h2 id="judul-momen">Momen</h2>
        <div class="isian">
          <label class="sakelar">
            <span>
              <b>Ingatkan momen dan hari besar</b>
              <small>Juga ditampilkan di kalender</small>
            </span>
            <span class="keadaan-sakelar" aria-hidden="true">
              {{ form.ingatkan_momen ? 'Nyala' : 'Mati' }}
            </span>
            <input
              v-model="form.ingatkan_momen"
              name="ingatkan_momen"
              type="checkbox"
              role="switch"
            />
          </label>
        </div>
      </section>

      <p v-if="galat" role="alert">{{ galat }}</p>
      <p v-if="tersimpan" role="status">Pengaturan disimpan.</p>
      <button type="submit" class="btn go simpan" :disabled="mengirim">Simpan pengaturan</button>
    </form>

    <BagianAkun />

    <nav class="tautan-lain" aria-label="Kebijakan">
      <RouterLink to="/privasi">Kebijakan privasi</RouterLink>
      <RouterLink to="/ketentuan">Ketentuan</RouterLink>
    </nav>
  </main>
</template>

<style scoped>
main {
  max-width: 960px;
  padding-top: 2.5rem;
}
.simpan {
  margin-bottom: 2rem;
}
h3 {
  margin: 0 0 0.5rem;
  font-size: 1rem;
}
.desain {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
/* Contoh warna: latar, aksen, dan teks desain itu pada mode yang sedang dipakai. */
.contoh {
  display: inline-flex;
  border: 1px solid var(--mut);
}
.contoh i {
  width: 12px;
  height: 18px;
  background: var(--bg);
}
.contoh i:nth-child(2) {
  background: var(--lime);
}
.contoh i:nth-child(3) {
  background: var(--ink);
}
.sakelar {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 56px;
  padding: 6px 0;
  border-bottom: 1px solid var(--hair);
  margin-bottom: 0.5rem;
  cursor: pointer;
}
.sakelar > :first-child {
  flex: 1;
}
.sakelar small {
  display: block;
}
.keadaan-sakelar {
  font-size: 12px;
  font-weight: 600;
}
.sakelar input[type='checkbox'] {
  appearance: none;
  display: flex;
  width: 52px;
  height: 28px;
  margin: 0;
  padding: 3px;
  border: 2px solid var(--ink);
  border-radius: var(--sudut-tag);
  cursor: pointer;
}
.sakelar input[type='checkbox']::before {
  content: '';
  width: 18px;
  height: 18px;
  border-radius: var(--sudut-tag);
  background: var(--mut);
}
.sakelar input[type='checkbox']:checked {
  justify-content: flex-end;
  background: var(--lime);
}
.sakelar input[type='checkbox']:checked::before {
  background: var(--di-terang);
}
.target {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
}
.target .bidang {
  width: 180px;
  margin-bottom: 0;
}
@media (max-width: 700px) {
  main {
    padding-top: 1.5rem;
  }
}
</style>
