<script setup lang="ts">
// Dialog modal dasar. Dipasang dengan v-if; fokus pindah ke [data-fokus] lalu kembali saat ditutup.
import { onBeforeUnmount, onMounted, useId, useTemplateRef } from 'vue'

withDefaults(defineProps<{ judul: string; nada?: 'biasa' | 'bahaya'; lapang?: boolean }>(), {
  nada: 'biasa',
})
/** Tombol Esc; induk yang memutuskan apakah dialog ditutup. */
const emit = defineEmits<{ tutup: [] }>()

const idJudul = useId()
const kotak = useTemplateRef<HTMLDialogElement>('kotak')
let asal: HTMLElement | null = null

onMounted(() => {
  asal = document.activeElement as HTMLElement | null
  const el = kotak.value!
  // jsdom belum punya showModal.
  if (typeof el.showModal === 'function') el.showModal()
  else el.setAttribute('open', '')
  el.querySelector<HTMLElement>('[data-fokus]')?.focus()
})
onBeforeUnmount(() => {
  if (typeof kotak.value?.close === 'function') kotak.value.close()
  if (asal?.isConnected) asal.focus()
})
</script>

<template>
  <dialog
    ref="kotak"
    :class="[nada, { lapang }]"
    :aria-labelledby="idJudul"
    @cancel.prevent="emit('tutup')"
    @keydown.esc.prevent="emit('tutup')"
  >
    <h2 :id="idJudul">{{ judul }}</h2>
    <slot />
  </dialog>
</template>

<style scoped>
dialog {
  width: min(28rem, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  overflow-y: auto;
  padding: 1.4rem;
  background: var(--paper);
  color: var(--ink);
  border: 2px solid var(--ink);
  border-top: 10px solid var(--lime);
  border-radius: var(--sudut);
  overflow-wrap: anywhere;
}
dialog.lapang {
  width: min(64rem, calc(100vw - 2rem));
}
dialog.bahaya {
  border-top-color: var(--coral);
}
dialog::backdrop {
  background: rgb(0 0 0 / 55%);
}
h2 {
  margin: 0 0 0.8rem;
  font-size: 1.15rem;
}
</style>
