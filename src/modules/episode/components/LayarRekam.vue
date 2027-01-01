<script setup lang="ts">
// Kartu cue dari kerangka: satu kalimat, poin, atau pertanyaan per kartu.
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { type IsiKerangka } from '../api'
import { angkaDiTeks } from './teksDraf'
import TeksTandai from './TeksTandai.vue'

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
    ...k.bagian.flatMap((b, i) => {
      const poin = b.poin.filter((p) => p.trim())
      const label = b.judul ? `Bagian ${i + 1} · ${b.judul}` : `Bagian ${i + 1}`
      return (poin.length ? poin : [b.judul]).map((teks) => [label, teks] as const)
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
  <!-- Di body: tab yang disembunyikan tidak ikut menyembunyikan layar ini. -->
  <Teleport to="body">
    <dialog
      ref="layar"
      aria-label="Layar rekam"
      @cancel.prevent="tutup"
      @keydown.left.prevent="geser(-1)"
      @keydown.right.prevent="geser(1)"
    >
      <header>
        <span class="tag lime">{{ kini?.[0] }}</span>
        <button type="button" class="btn" data-aksi="tutup-rekam" @click="tutup">Tutup</button>
      </header>
      <div class="isi" aria-live="polite">
        <p><TeksTandai :teks="kini?.[1] ?? ''" :angka="angkaDicek" /></p>
        <small v-if="cek">cek angka ini: {{ cek }}</small>
      </div>
      <footer>
        <div class="posisi">
          <span class="wide">{{ nomor + 1 }} dari {{ kartu.length }}</span>
          <span class="kecil">Panah kiri dan kanan untuk pindah kartu</span>
        </div>
        <div class="jejak" aria-hidden="true">
          <span v-for="(_, i) in kartu" :key="i" :class="{ lewat: i <= nomor }"></span>
        </div>
        <div class="tombol">
          <!-- aria-disabled, bukan disabled, agar fokus papan ketik tidak hilang di ujung. -->
          <button
            type="button"
            class="btn"
            data-aksi="mundur-kartu"
            :aria-disabled="nomor === 0"
            @click="geser(-1)"
          >
            <span aria-hidden="true">‹</span> Mundur
          </button>
          <button
            type="button"
            class="btn go"
            data-aksi="maju-kartu"
            autofocus
            :aria-disabled="nomor >= kartu.length - 1"
            @click="geser(1)"
          >
            Kartu berikutnya <span aria-hidden="true">›</span>
          </button>
        </div>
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
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: clamp(16px, 2.4vw, 32px) clamp(16px, 4vw, 48px);
  border: 0;
  background: var(--bg);
  color: var(--ink);
}
dialog[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 16px;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
header .tag {
  overflow-wrap: anywhere;
  font-size: 15px;
}
.isi {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  justify-content: safe center;
}
p {
  margin: 0;
  font-family: var(--lebar);
  font-stretch: var(--regang);
  font-weight: 800;
  font-size: clamp(40px, 6vw, 84px);
  line-height: 1.12;
  overflow-wrap: anywhere;
}
small {
  margin-top: 1rem;
  font-size: 1rem;
  font-weight: 700;
  color: var(--late);
}
.posisi {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 1rem;
}
.posisi .wide {
  font-size: clamp(18px, 3vw, 28px);
}
.jejak {
  display: flex;
  gap: 2px;
  margin: 10px 0 16px;
}
.jejak span {
  flex: 1;
  height: 14px;
  background: var(--hair);
}
.jejak .lewat {
  background: var(--ink);
}
.tombol {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 12px;
}
.tombol button {
  min-height: 96px;
  font-size: 1.1rem;
}
.tombol button[aria-disabled='true'] {
  opacity: 0.55;
}
@media (max-width: 700px) {
  .posisi .kecil {
    display: none;
  }
}
@media (max-height: 500px) {
  p {
    font-size: 28px;
  }
  .tombol button {
    min-height: 56px;
  }
}
</style>
