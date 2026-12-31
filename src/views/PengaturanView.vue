<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { pesanGalat, type Pengaturan } from '../api/klien'
import { usePengaturanStore } from '../stores/pengaturan'
import { pilihTema, tema, TEMA, type Tema } from '../tema'

const SAKELAR = [
  ['email_laporan', 'Email laporan mingguan'],
  ['email_pengingat', 'Email pengingat harian (jadwal, persiapan, ide, momen, target, tonggak)'],
  ['email_kanal_terputus', 'Email bila kanal terputus'],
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
    <h1>Pengaturan</h1>
    <nav class="tautan-lain" aria-label="Terkait">
      <RouterLink to="/akun">Akun</RouterLink>
    </nav>
    <fieldset>
      <legend>Tema di perangkat ini</legend>
      <label v-for="(nama, kunci) in TEMA" :key="kunci" class="pilih">
        <input
          type="radio"
          name="tema"
          :value="kunci"
          :checked="tema === kunci"
          @change="pilihTema(kunci as Tema)"
        />
        {{ nama }}
      </label>
    </fieldset>
    <p v-if="toko.data.memuat" role="status">Memuat pengaturan...</p>
    <template v-if="toko.data.galat">
      <p role="alert">{{ toko.data.galat }}</p>
      <button type="button" data-aksi="ulang" @click="toko.muat">Coba lagi</button>
    </template>

    <form v-if="form" class="lembar" @submit.prevent="simpan(form)" @input="tersimpan = false">
      <p>
        <label>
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
      </p>
      <p v-for="[kunci, nama] in SAKELAR" :key="kunci">
        <label class="pilih"
          ><input v-model="form[kunci]" :name="kunci" type="checkbox" /> {{ nama }}</label
        >
      </p>
      <p>Notifikasi di aplikasi tetap muncul walau emailnya dimatikan.</p>
      <fieldset>
        <legend>Target terbit</legend>
        <p>
          <label>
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
        </p>
        <p>
          <label>
            Periode
            <select v-model="form.target_periode" name="target_periode">
              <option value="minggu">Per minggu (Senin sampai Minggu)</option>
              <option value="bulan">Per bulan</option>
            </select>
          </label>
        </p>
        <p id="bantuan-target">Kosongkan jumlah untuk mematikan target.</p>
      </fieldset>
      <p>
        <label class="pilih">
          <input v-model="form.ingatkan_momen" name="ingatkan_momen" type="checkbox" />
          Ingatkan momen dan hari besar, dan tampilkan di kalender
        </label>
      </p>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <p v-if="tersimpan" role="status">Pengaturan disimpan.</p>
      <button type="submit" :disabled="mengirim">Simpan</button>
    </form>
  </main>
</template>

<style scoped>
main {
  max-width: 40rem;
}
fieldset {
  margin: 0 0 0.75rem;
}
p {
  margin: 0.25rem 0;
}
</style>
