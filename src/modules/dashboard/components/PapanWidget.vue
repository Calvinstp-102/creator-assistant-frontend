<script setup lang="ts">
// Susunan widget milik pengguna. Saat mengatur, tiap widget punya alat geser, pindah, ukuran, hapus.
import Sortable from 'sortablejs'
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import IkonGaris from '../../../global/components/IkonGaris.vue'
import type { LebarWidget } from '../api'
import type { WidgetLayar } from '../stores/susunan'
import { pakaiData } from '../useData'
import { berupaAngka, NAMA_LEBAR, namaWidget, pilihanUkuran } from '../widget'
import IsiWidget from './kartu/IsiWidget.vue'

const { susunan, tampil } = pakaiData()

/** Saat mengatur, widget yang datanya belum ada tetap tampil supaya bisa dipindah. */
const petak = computed(() =>
  susunan.mengatur ? susunan.terlihat : susunan.terlihat.filter((w) => tampil(w.jenis)),
)

const papan = useTemplateRef<HTMLElement>('papan')
const kabar = ref('')

async function fokus(kunci: string | undefined, aksi: string) {
  await nextTick()
  const tombol = kunci
    ? papan.value?.querySelector<HTMLElement>(`[data-kunci="${kunci}"] [data-aksi="${aksi}"]`)
    : document.querySelector<HTMLElement>('[data-aksi="tambah-widget"]')
  tombol?.focus()
}

function pindah(w: WidgetLayar, ke: number) {
  const jumlah = petak.value.length
  if (ke < 0 || ke >= jumlah) {
    kabar.value = `${namaWidget(w)} sudah paling ${ke < 0 ? 'atas' : 'bawah'}.`
    return
  }
  susunan.pindah(w.kunci, ke)
  kabar.value = `${namaWidget(w)} dipindah ke urutan ${ke + 1} dari ${jumlah}.`
}

/** Memindah elemen melepas fokusnya, jadi dikembalikan ke tombol yang sama. */
function pindahDanFokus(w: WidgetLayar, ke: number, aksi: string) {
  pindah(w, ke)
  void fokus(w.kunci, aksi)
}

function ukur(w: WidgetLayar, nilai: string) {
  const lebar = Number(nilai) as LebarWidget
  susunan.ukur(w.kunci, lebar)
  kabar.value = `Ukuran ${namaWidget(w)}: ${NAMA_LEBAR[lebar]}.`
}

function hapus(w: WidgetLayar, i: number) {
  const tetangga = petak.value[i + 1] ?? petak.value[i - 1]
  susunan.hapus(w.kunci)
  kabar.value = `${namaWidget(w)} dihapus.`
  void fokus(tetangga?.kunci, 'hapus-widget')
}

let penggeser: Sortable | undefined
let sesudahnya: ChildNode | null = null
function lepas() {
  penggeser?.destroy()
  penggeser = undefined
}
watch(
  [papan, () => susunan.mengatur],
  () => {
    lepas()
    if (!papan.value || !susunan.mengatur) return
    penggeser = Sortable.create(papan.value, {
      handle: '[data-aksi="geser-widget"]',
      draggable: '.petak',
      ghostClass: 'bayangan',
      animation: 150,
      // Seret bawaan peramban tidak jalan dari tombol (Firefox) dan di layar sentuh.
      forceFallback: true,
      // Di HP menu bawah menutupi tepi; gulir otomatis harus mulai sebelum itu.
      scrollSensitivity: 100,
      onStart: ({ item }) => (sesudahnya = item.nextSibling),
      onEnd: ({ item, from, newDraggableIndex: ke }) => {
        // Urutan elemen dipegang Vue: kembalikan dulu, lalu ubah datanya.
        from.insertBefore(item, sesudahnya)
        const w = petak.value.find((x) => x.kunci === item.dataset.kunci)
        if (w && ke !== undefined) pindah(w, ke)
      },
    })
  },
  { immediate: true, flush: 'post' },
)
onBeforeUnmount(lepas)
</script>

<template>
  <div ref="papan" class="papan-widget" :inert="susunan.menyimpan || undefined">
    <div
      v-for="(w, i) in petak"
      :key="w.kunci"
      class="petak"
      :class="{ diatur: susunan.mengatur, kecil: !susunan.mengatur && berupaAngka(w) }"
      :style="{ '--l': w.lebar }"
      :data-kartu="w.jenis"
      :data-kunci="w.kunci"
    >
      <div v-if="susunan.mengatur" class="alat" role="group" :aria-label="`Atur ${namaWidget(w)}`">
        <button
          type="button"
          class="geser"
          data-aksi="geser-widget"
          :aria-label="`Geser ${namaWidget(w)}, atau pakai tombol panah`"
          @keydown.up.prevent="pindahDanFokus(w, i - 1, 'geser-widget')"
          @keydown.left.prevent="pindahDanFokus(w, i - 1, 'geser-widget')"
          @keydown.down.prevent="pindahDanFokus(w, i + 1, 'geser-widget')"
          @keydown.right.prevent="pindahDanFokus(w, i + 1, 'geser-widget')"
        >
          <IkonGaris nama="geser" />
        </button>
        <button
          type="button"
          data-aksi="naik"
          :aria-label="`Naikkan ${namaWidget(w)}`"
          :aria-disabled="i === 0"
          @click="pindahDanFokus(w, i - 1, 'naik')"
        >
          <IkonGaris nama="naik" />
        </button>
        <button
          type="button"
          data-aksi="turun"
          :aria-label="`Turunkan ${namaWidget(w)}`"
          :aria-disabled="i === petak.length - 1"
          @click="pindahDanFokus(w, i + 1, 'turun')"
        >
          <IkonGaris nama="turun" />
        </button>
        <select
          :aria-label="`Ukuran ${namaWidget(w)}`"
          :value="w.lebar"
          @change="ukur(w, ($event.target as HTMLSelectElement).value)"
        >
          <option v-for="l in pilihanUkuran(w)" :key="l" :value="l">{{ NAMA_LEBAR[l] }}</option>
        </select>
        <button
          type="button"
          class="hapus"
          data-aksi="hapus-widget"
          :aria-label="`Hapus ${namaWidget(w)}`"
          @click="hapus(w, i)"
        >
          <IkonGaris nama="tutup" />
        </button>
      </div>
      <!-- Selagi mengatur, tombol dan tautan di dalam kartu tidak ikut tertekan. -->
      <div class="isi-petak" :inert="susunan.mengatur || undefined">
        <IsiWidget v-if="tampil(w.jenis)" :widget="w" />
        <div v-else class="kartu">
          <h2>{{ namaWidget(w) }}</h2>
          <p class="kecil">Datanya belum ada.</p>
        </div>
      </div>
    </div>
  </div>
  <p v-if="susunan.mengatur" class="sr" aria-live="polite" data-bagian="kabar-widget">
    {{ kabar }}
  </p>
</template>

<style scoped>
.petak.diatur {
  border: 2px dashed var(--mut);
  border-radius: var(--sudut);
}
/* Kartu Koran data tidak punya jarak samping sendiri. */
.diatur .isi-petak {
  padding: 8px;
}
.bayangan {
  opacity: 0.4;
}
.alat {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-bottom: 1px solid var(--hair);
}
.alat button {
  min-width: 44px;
  padding: 0;
  border: 0;
}
.alat button[aria-disabled='true'] {
  color: var(--mut);
  opacity: 0.5;
}
.alat .geser {
  cursor: grab;
  touch-action: none;
}
.alat select {
  min-width: 0;
  padding: 0 6px;
  font-size: 13px;
}
.alat .hapus {
  margin-left: auto;
  color: var(--late);
}
h2,
p {
  margin: 0;
}
</style>
