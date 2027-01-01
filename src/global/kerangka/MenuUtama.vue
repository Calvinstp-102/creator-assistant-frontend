<script setup lang="ts">
// Menu dua tingkat di kepala semua desain. Tampilan butirnya diatur kepala masing-masing.
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import IkonGaris from '../components/IkonGaris.vue'
import { useMenu } from './useMenu'

const { menu, rute } = useMenu()
const nav = useTemplateRef<HTMLElement>('nav')
/** id kelompok yang sub menunya terbuka. */
const terbuka = ref('')

const tutup = () => (terbuka.value = '')
const alih = (id: string) => (terbuka.value = terbuka.value === id ? '' : id)

/** Esc menutup dan mengembalikan fokus ke tombolnya. */
function tutupDanFokus() {
  const tombol = nav.value?.querySelector<HTMLElement>('[aria-expanded="true"]')
  tutup()
  tombol?.focus()
}
function tekanEsc({ key }: KeyboardEvent) {
  if (key === 'Escape' && terbuka.value) tutupDanFokus()
}
function fokusPindah({ relatedTarget }: FocusEvent) {
  if (relatedTarget && !nav.value?.contains(relatedTarget as Node)) tutup()
}
function tekanDiLuar({ target }: Event) {
  if (!nav.value?.contains(target as Node)) tutup()
}

watch(() => rute.fullPath, tutup)
onMounted(() => {
  document.addEventListener('pointerdown', tekanDiLuar)
  document.addEventListener('keydown', tekanEsc)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', tekanDiLuar)
  document.removeEventListener('keydown', tekanEsc)
})
</script>

<template>
  <nav ref="nav" class="atas" aria-label="Utama" @focusout="fokusPindah">
    <template v-for="m in menu" :key="m.id">
      <!-- custom: RouterLink menandai aria-current tanpa melihat query. -->
      <RouterLink v-if="m.ke !== undefined" v-slot="{ href, navigate }" :to="m.ke" custom>
        <a
          class="butir"
          :href="href"
          :title="m.nama"
          :aria-current="m.kini ? 'page' : undefined"
          @click="navigate"
        >
          <IkonGaris v-if="m.ikon" :nama="m.ikon" :ukuran="18" /><span>{{ m.nama }}</span>
        </a>
      </RouterLink>
      <div v-else class="kelompok">
        <button
          type="button"
          class="butir"
          :title="m.nama"
          :aria-expanded="terbuka === m.id"
          :aria-controls="`sub-${m.id}`"
          :aria-current="m.kini ? 'true' : undefined"
          @click="alih(m.id)"
        >
          <IkonGaris v-if="m.ikon" :nama="m.ikon" :ukuran="18" /><span>{{ m.nama }}</span>
          <span class="panah" aria-hidden="true"></span>
        </button>
        <ul v-show="terbuka === m.id" :id="`sub-${m.id}`" class="sub">
          <li v-for="a in m.anak" :key="a.id">
            <RouterLink v-slot="{ href, navigate }" :to="a.ke" custom>
              <a
                :href="href"
                :title="a.nama"
                :aria-current="a.kini ? 'page' : undefined"
                @click="[navigate($event), tutup()]"
              >
                <IkonGaris v-if="a.ikon" :nama="a.ikon" :ukuran="18" /><span>{{ a.nama }}</span>
              </a>
            </RouterLink>
          </li>
        </ul>
      </div>
    </template>
  </nav>
</template>

<style scoped>
.atas {
  display: flex;
  flex-wrap: wrap;
}
.kelompok {
  position: relative;
}
.butir {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--menu-sudut);
  font-weight: 400;
  text-decoration: none;
}
/* Nama menu diisi pengelola, jadi bisa panjang. */
.butir span {
  max-width: 11rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.panah {
  flex: none;
  width: 7px;
  height: 7px;
  margin: -4px 0 0 2px;
  border: solid currentColor;
  border-width: 0 2px 2px 0;
  rotate: 45deg;
}
[aria-expanded='true'] .panah {
  margin-top: 4px;
  rotate: 225deg;
}
.sub {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 8;
  min-width: 220px;
  max-width: 320px;
  margin: 0;
  padding: 6px;
  border: 2px solid var(--ink);
  border-radius: var(--sudut);
  background: var(--paper);
  color: var(--ink);
  list-style: none;
}
.sub a {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 12px;
  border-radius: var(--sudut-kecil);
  text-decoration: none;
  overflow-wrap: anywhere;
}
.sub a[aria-current] {
  background: var(--ink);
  color: var(--bg);
  font-weight: 600;
}
.sub a:focus-visible {
  outline-color: var(--ink);
  outline-offset: -4px;
  box-shadow: none;
}
.sub a[aria-current]:focus-visible {
  outline-color: var(--bg);
}
/* Di HP menunya ada di dok bawah. */
@media (max-width: 700px) {
  .atas {
    display: none;
  }
}
</style>
