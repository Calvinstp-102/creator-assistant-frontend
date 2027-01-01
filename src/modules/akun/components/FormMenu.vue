<script setup lang="ts">
// Tambah atau ubah menu. Kepala kelompok tidak punya modul dan alamat; halaman wajib punya keduanya.
import { computed, reactive } from 'vue'
import DialogBingkai from '../../../global/components/DialogBingkai.vue'
import IkonGaris, { IKON } from '../../../global/components/IkonGaris.vue'
import { ikonDikenal } from '../../../global/menu'
import type { IsianMenu, MenuKelola, ModulKelola, SubMenuKelola } from '../../../global/modulApi'

const props = defineProps<{
  menu?: MenuKelola | SubMenuKelola
  /** id kepala kelompok tempat menu ini berada; null di tingkat atas. */
  induk: string | null
  /** Punya sub menu: harus tetap kepala kelompok. */
  berisi: boolean
  kepala: MenuKelola[]
  modul: ModulKelola[]
  galat: string
  mengirim: boolean
}>()
const emit = defineEmits<{ tutup: []; simpan: [isi: IsianMenu] }>()

const form = reactive({
  nama: props.menu?.nama ?? '',
  jenis: props.menu?.alamat === null ? 'kelompok' : 'halaman',
  induk: props.induk ?? '',
  modul: props.menu?.modul ?? '',
  alamat: props.menu?.alamat ?? '',
  ikon: props.menu?.ikon ?? '',
})
const halaman = computed(() => form.jenis === 'halaman')
const pilihanInduk = computed(() => props.kepala.filter((k) => k.id !== props.menu?.id))

const simpan = () =>
  emit('simpan', {
    nama: form.nama,
    induk_id: halaman.value ? form.induk || null : null,
    modul: halaman.value ? form.modul || null : null,
    alamat: halaman.value ? form.alamat || null : null,
    ikon: form.ikon || null,
  })
</script>

<template>
  <DialogBingkai :judul="menu ? 'Ubah menu' : 'Tambah menu'" @tutup="emit('tutup')">
    <form data-form="menu" @submit.prevent="simpan">
      <label class="bidang">
        Nama
        <input v-model.trim="form.nama" name="nama" maxlength="60" required data-fokus />
      </label>
      <p v-if="berisi">Menu ini punya sub menu, jadi tetap kepala kelompok.</p>
      <label v-else class="bidang">
        Jenis
        <select v-model="form.jenis" name="jenis">
          <option value="halaman">Halaman</option>
          <option value="kelompok">Kepala kelompok (berisi sub menu)</option>
        </select>
      </label>
      <template v-if="halaman">
        <label class="bidang">
          Letak
          <select v-model="form.induk" name="induk">
            <option value="">Tingkat atas</option>
            <option v-for="k in pilihanInduk" :key="k.id" :value="k.id">
              Di dalam {{ k.nama }}
            </option>
          </select>
        </label>
        <label class="bidang">
          Modul
          <select v-model="form.modul" name="modul" required>
            <option value="" disabled>Pilih modul</option>
            <option v-for="m in modul" :key="m.id" :value="m.kode">{{ m.nama }}</option>
          </select>
        </label>
        <div class="bidang">
          <label for="menu-alamat">Alamat</label>
          <input
            id="menu-alamat"
            v-model.trim="form.alamat"
            name="alamat"
            maxlength="200"
            pattern="/(?!/).*"
            required
            autocapitalize="none"
            autocomplete="off"
            aria-describedby="bantuan-alamat"
          />
          <small id="bantuan-alamat">Alamat di dalam aplikasi, misalnya /kalender.</small>
        </div>
      </template>
      <label class="bidang">
        Ikon
        <span class="ikon">
          <select v-model="form.ikon" name="ikon">
            <option value="">Tanpa ikon</option>
            <option v-for="i in IKON" :key="i" :value="i">{{ i }}</option>
          </select>
          <IkonGaris v-if="ikonDikenal(form.ikon)" :nama="ikonDikenal(form.ikon)!" />
        </span>
      </label>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <div class="aksi-dialog">
        <button type="button" class="btn thin" :disabled="mengirim" @click="emit('tutup')">
          Batal
        </button>
        <button type="submit" class="btn go" :disabled="mengirim">Simpan</button>
      </div>
    </form>
  </DialogBingkai>
</template>

<style scoped>
small {
  font-weight: 400;
}
.ikon {
  display: flex;
  align-items: center;
  gap: 12px;
}
</style>
