<script setup lang="ts">
// Koran data: kepala koran (tanggal, logo, alat) dengan menu di tengah di bawahnya.
import { computed } from 'vue'
import { useAkunStore } from '../../modules/akun/stores/akun'
import gelap from '../../assets/merek/logo-satu-baris_gelap.svg'
import terang from '../../assets/merek/logo-satu-baris_terang.svg'
import IkonGaris from '../components/IkonGaris.vue'
import { tanggalLengkap } from '../format'
import { hariIniDi } from '../jadwal'
import AlatBilah from './AlatBilah.vue'
import MerekAplikasi from './MerekAplikasi.vue'
import { useMenu } from './useMenu'

const akun = useAkunStore()
const { menu } = useMenu()
const tanggal = computed(() => tanggalLengkap(hariIniDi(akun.pengguna?.zona_waktu)))
</script>

<template>
  <header>
    <div class="kepala-koran">
      <span class="mono tanggal">{{ tanggal }}</span>
      <span class="lebar">
        <img class="hanya-terang" :src="terang" alt="Creator Assistant" />
        <img class="hanya-gelap" :src="gelap" alt="Creator Assistant" />
      </span>
      <MerekAplikasi class="sempit" />
      <AlatBilah class="alat-koran" />
    </div>
    <div class="baris-menu">
      <nav class="atas" aria-label="Utama">
        <RouterLink
          v-for="m in menu"
          :key="m.ke"
          :to="m.ke"
          :aria-current="m.kini ? 'page' : undefined"
        >
          <IkonGaris :nama="m.ikon" :ukuran="18" />{{ m.nama }}
        </RouterLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.kepala-koran {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 14px 40px 10px;
  border-bottom: 1px solid var(--ink);
}
.tanggal {
  font-size: 13px;
  color: var(--mut);
}
.lebar img {
  width: 305px;
  height: auto;
}
.sempit {
  display: none;
}
.alat-koran {
  justify-self: end;
}
.baris-menu {
  margin: 0 40px;
  border-bottom: var(--bilah-garis);
}
.atas {
  display: flex;
  justify-content: center;
  gap: 24px;
}
.atas a {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  text-decoration: none;
}
.atas a[aria-current] {
  color: var(--menu-ink);
  box-shadow: var(--menu-bayang);
  font-weight: 700;
}
@media (max-width: 900px) {
  .lebar img {
    width: 240px;
  }
}
@media (max-width: 700px) {
  .kepala-koran {
    display: flex;
    justify-content: space-between;
    padding: 8px 6px;
  }
  .tanggal,
  .lebar,
  .baris-menu {
    display: none;
  }
  .sempit {
    display: block;
  }
}
</style>
