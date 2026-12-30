<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { pesanGalat, type Pengaturan } from '../api/klien'
import { usePengaturanStore } from '../stores/pengaturan'

const SAKELAR = [
  ['email_laporan', 'Email laporan mingguan'],
  ['email_pengingat', 'Email pengingat jadwal tayang (H-3 dan H-1) dan bila lama tidak upload'],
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
  await toko.simpan({ ...isi }).then(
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
    <p v-if="toko.data.memuat" role="status">Memuat pengaturan...</p>
    <template v-if="toko.data.galat">
      <p role="alert">{{ toko.data.galat }}</p>
      <button type="button" data-aksi="ulang" @click="toko.muat">Coba lagi</button>
    </template>

    <form v-if="form" @submit.prevent="simpan(form)" @input="tersimpan = false">
      <p>
        <label>
          Ingatkan bila tidak upload selama (hari)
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
        <label><input v-model="form[kunci]" :name="kunci" type="checkbox" /> {{ nama }}</label>
      </p>
      <p>Notifikasi di aplikasi tetap muncul walau emailnya dimatikan.</p>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <p v-if="tersimpan" role="status">Pengaturan disimpan.</p>
      <button type="submit" :disabled="mengirim">Simpan</button>
    </form>
  </main>
</template>
