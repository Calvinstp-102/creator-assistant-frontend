<script setup lang="ts">
// Tombol bawah di HP, paling banyak lima. Sub menu dibuka sebagai lembar pilihan.
import { computed, ref, watch } from 'vue'
import DialogBingkai from '../components/DialogBingkai.vue'
import IkonGaris from '../components/IkonGaris.vue'
import { useMenu } from './useMenu'

const MAKS = 5

const { menu, rute } = useMenu()
const tombol = computed(() => {
  if (menu.value.length <= MAKS) return menu.value
  const sisa = menu.value.slice(MAKS - 1)
  return [
    ...menu.value.slice(0, MAKS - 1),
    {
      id: 'lainnya',
      nama: 'Lainnya',
      ikon: 'geser' as const,
      ke: undefined,
      kini: sisa.some((m) => m.kini),
      anak: sisa.flatMap((m) => (m.ke === undefined ? m.anak : [{ ...m, ke: m.ke }])),
    },
  ]
})

const dipilih = ref('')
const lembar = computed(() => tombol.value.find((m) => m.id === dipilih.value && m.anak.length))
const tutup = () => (dipilih.value = '')
watch(() => rute.fullPath, tutup)
</script>

<template>
  <nav class="dok" aria-label="Utama, bawah">
    <template v-for="m in tombol" :key="m.id">
      <RouterLink v-if="m.ke !== undefined" v-slot="{ href, navigate }" :to="m.ke" custom>
        <a class="butir" :href="href" :aria-current="m.kini ? 'page' : undefined" @click="navigate">
          <IkonGaris v-if="m.ikon" :nama="m.ikon" /><span>{{ m.nama }}</span>
        </a>
      </RouterLink>
      <button
        v-else
        type="button"
        class="butir"
        aria-haspopup="dialog"
        :aria-expanded="dipilih === m.id"
        :aria-current="m.kini ? 'true' : undefined"
        @click="dipilih = m.id"
      >
        <IkonGaris v-if="m.ikon" :nama="m.ikon" /><span>{{ m.nama }}</span>
      </button>
    </template>
  </nav>

  <DialogBingkai v-if="lembar" :judul="lembar.nama" class="lembar-menu" @tutup="tutup">
    <ul>
      <li v-for="(a, i) in lembar.anak" :key="a.id">
        <RouterLink v-slot="{ href, navigate }" :to="a.ke" custom>
          <a
            :href="href"
            :aria-current="a.kini ? 'page' : undefined"
            :data-fokus="i === 0 ? '' : undefined"
            @click="[navigate($event), tutup()]"
          >
            <IkonGaris v-if="a.ikon" :nama="a.ikon" />{{ a.nama }}
          </a>
        </RouterLink>
      </li>
    </ul>
    <button type="button" class="btn thin" data-aksi="tutup-lembar" @click="tutup">Tutup</button>
  </DialogBingkai>
</template>

<style scoped>
.dok {
  display: none;
}
.lembar-menu {
  width: 100%;
  max-width: 100%;
  margin: auto 0 0;
  border-width: 2px 0 0;
  border-radius: var(--sudut) var(--sudut) 0 0;
}
ul {
  margin: 0 0 1rem;
  padding: 0;
  list-style: none;
}
li a {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 0 12px;
  border-bottom: 1px solid var(--hair);
  text-decoration: none;
}
li a[aria-current] {
  background: var(--ink);
  color: var(--bg);
  font-weight: 600;
}
li a:focus-visible {
  outline-offset: -4px;
  box-shadow: none;
}
li a[aria-current]:focus-visible {
  outline-color: var(--bg);
}
.lembar-menu .btn {
  width: 100%;
}
@media (max-width: 700px) {
  .dok {
    position: fixed;
    inset: auto 0 0;
    z-index: 9;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    border-top: 2px solid var(--ink);
    background: var(--paper);
  }
  .butir {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-width: 0;
    min-height: 62px;
    padding: 0 2px;
    border: 0;
    border-radius: 0;
    font-size: 12px;
    font-weight: 400;
    text-decoration: none;
  }
  .butir span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .butir[aria-current] {
    box-shadow: inset 0 3px 0 var(--ink);
    font-weight: 800;
  }
  :root[data-desain='warung-pop'] .butir[aria-current] {
    background: var(--lime);
    box-shadow: none;
    color: var(--di-terang);
  }
}
</style>
