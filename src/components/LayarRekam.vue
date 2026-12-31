<script setup lang="ts">
// Kartu cue dari kerangka: satu kalimat, poin, atau pertanyaan per kartu.
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import type { IsiKerangka } from '../api/klien'
import { angkaDiTeks } from './teksDraf'

const props = defineProps<{
  kerangka: IsiKerangka
  namaDaftar: string
  /** Angka yang tidak ada di bahan, jadi perlu dicek sebelum diucapkan. */
  angkaDicek: string[]
}>()
const emit = defineEmits<{ tutup: [] }>()

const kalimat = (teks: string) => teks.split(/(?<=[.!?])\s+|\n+/)

const kartu = computed(() => {
  const k = props.kerangka
  return [
    ...kalimat(k.pembuka).map((teks) => ['Pembuka', teks] as const),
    ...k.bagian.flatMap((b) => {
      const poin = b.poin.filter((p) => p.trim())
      return (poin.length ? poin : [b.judul]).map((teks) => [b.judul, teks] as const)
    }),
    ...kalimat(k.penutup).map((teks) => ['Penutup', teks] as const),
    ...k.daftar.map((teks) => [props.namaDaftar, teks] as const),
  ].filter(([, teks]) => teks.trim())
})

const nomor = ref(0)
const kini = computed(() => kartu.value[nomor.value])
const cek = computed(() => angkaDiTeks(kini.value?.[1] ?? '', props.angkaDicek).join(', '))
const geser = (arah: number) => {
  nomor.value = Math.max(0, Math.min(kartu.value.length - 1, nomor.value + arah))
}

// Dialog modal menahan fokus di layar ini dan mengembalikannya saat ditutup.
const layar = useTemplateRef<HTMLDialogElement>('layar')
onMounted(() => {
  if (layar.value?.showModal) layar.value.showModal()
  else layar.value?.setAttribute('open', '')
})
const tutup = () => {
  layar.value?.close?.()
  emit('tutup')
}
</script>

<template>
  <!-- Di body: leluhurnya (bangku detail) bisa disembunyikan di layar sempit. -->
  <Teleport to="body">
    <dialog
      ref="layar"
      aria-label="Layar rekam"
      @cancel.prevent="tutup"
      @keydown.left.prevent="geser(-1)"
      @keydown.right.prevent="geser(1)"
    >
      <header>
        <b>{{ kini?.[0] }}</b>
        <span>{{ nomor + 1 }} dari {{ kartu.length }}</span>
        <button type="button" data-aksi="tutup-rekam" @click="tutup">Tutup</button>
      </header>
      <div class="isi" aria-live="polite">
        <p>{{ kini?.[1] }}</p>
        <small v-if="cek">cek angka ini: {{ cek }}</small>
      </div>
      <footer>
        <!-- aria-disabled, bukan disabled, agar fokus papan ketik tidak hilang di ujung. -->
        <button
          type="button"
          data-aksi="mundur-kartu"
          :aria-disabled="nomor === 0"
          @click="geser(-1)"
        >
          Mundur
        </button>
        <button
          type="button"
          class="utama"
          data-aksi="maju-kartu"
          autofocus
          :aria-disabled="nomor >= kartu.length - 1"
          @click="geser(1)"
        >
          Kartu berikutnya
        </button>
      </footer>
    </dialog>
  </Teleport>
</template>

<style scoped>
dialog {
  position: fixed;
  inset: 0;
  z-index: 10;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: var(--kertas);
  color: var(--tinta);
}
dialog[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
}
header,
footer {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
}
header {
  border-bottom: 4px solid var(--kunyit);
}
header b {
  flex: 1;
  font: 600 1.2rem var(--sempit);
}
.isi {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  justify-content: safe center;
  padding: 1rem clamp(1rem, 5vw, 4rem);
}
p {
  margin: 0;
  font-weight: 700;
  font-size: clamp(1.8rem, 5.4vw, 4.4rem);
  line-height: 1.15;
  overflow-wrap: anywhere;
}
small {
  margin-top: 1rem;
  font-size: 1rem;
  font-weight: 700;
  color: var(--merah);
}
footer {
  justify-content: space-between;
  border-top: 1px solid var(--bingkai);
}
footer button {
  min-height: 64px;
  flex: 1;
}
footer button[aria-disabled='true'] {
  opacity: 0.55;
}
</style>
