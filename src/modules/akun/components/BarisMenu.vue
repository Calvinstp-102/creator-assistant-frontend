<script setup lang="ts">
// Satu menu di Kelola: keterangan, sakelar tampil, dan tombolnya.
import IkonGaris from '../../../global/components/IkonGaris.vue'
import { ikonDikenal } from '../../../global/menu'
import type { SubMenuKelola } from '../../../global/modulApi'

defineProps<{
  menu: SubMenuKelola
  namaModul: string
  tanpaHalaman: boolean
  pertama: boolean
  terakhir: boolean
}>()
defineEmits<{ pindah: [langkah: -1 | 1]; atur: [peristiwa: Event]; ubah: []; hapus: [] }>()
</script>

<template>
  <div class="baris" :data-menu="menu.id">
    <div class="nama">
      <b>
        <IkonGaris v-if="ikonDikenal(menu.ikon)" :nama="ikonDikenal(menu.ikon)!" :ukuran="18" />
        {{ menu.nama }}
      </b>
      <small v-if="menu.alamat !== null">{{ menu.alamat }} · modul {{ namaModul }}</small>
      <small v-else>Kepala kelompok</small>
      <span v-if="tanpaHalaman" class="tag coral">Halaman belum ada</span>
    </div>
    <label class="sakelar">
      <span class="sr">Tampilkan menu {{ menu.nama }}</span>
      <span class="keadaan-sakelar" aria-hidden="true">{{ menu.aktif ? 'Tampil' : 'Mati' }}</span>
      <input
        type="checkbox"
        role="switch"
        data-aksi="menu-aktif"
        :checked="menu.aktif"
        @change="$emit('atur', $event)"
      />
    </label>
    <div class="aksi">
      <button
        type="button"
        class="ib"
        data-aksi="naik"
        :aria-label="`Naikkan ${menu.nama}`"
        :aria-disabled="pertama"
        @click="$emit('pindah', -1)"
      >
        <IkonGaris nama="naik" />
      </button>
      <button
        type="button"
        class="ib"
        data-aksi="turun"
        :aria-label="`Turunkan ${menu.nama}`"
        :aria-disabled="terakhir"
        @click="$emit('pindah', 1)"
      >
        <IkonGaris nama="turun" />
      </button>
      <button
        type="button"
        data-aksi="ubah-menu"
        :aria-label="`Ubah menu ${menu.nama}`"
        @click="$emit('ubah')"
      >
        Ubah
      </button>
      <button
        type="button"
        class="bahaya"
        data-aksi="hapus-menu"
        :aria-label="`Hapus menu ${menu.nama}`"
        @click="$emit('hapus')"
      >
        Hapus
      </button>
    </div>
  </div>
</template>

<style scoped src="./sakelar.css"></style>
<style scoped src="./kelola.css"></style>
