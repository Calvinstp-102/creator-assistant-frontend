<script setup lang="ts">
// Lonceng, mode terang/gelap, dan pengaturan.
import IkonGaris from '../components/IkonGaris.vue'
import { gantiTema, tema, TEMA } from '../tema'
import { useMenu } from './useMenu'

const { rute, notifikasi, adaNotifikasi, labelLonceng } = useMenu()
</script>

<template>
  <div class="alat">
    <RouterLink
      v-if="adaNotifikasi"
      to="/notifikasi"
      class="ib"
      :aria-label="labelLonceng"
      :aria-current="rute.path === '/notifikasi' ? 'page' : undefined"
    >
      <IkonGaris nama="lonceng" />
      <span v-if="notifikasi.belumDibaca" class="titik" aria-hidden="true">
        {{ notifikasi.belumDibaca }}
      </span>
    </RouterLink>
    <button
      type="button"
      class="ib tema"
      data-aksi="tema"
      :aria-label="`Mode: ${TEMA[tema].toLowerCase()}`"
      :title="`Mode: ${TEMA[tema].toLowerCase()}`"
      @click="gantiTema"
    >
      <IkonGaris :nama="tema" />
    </button>
    <RouterLink
      to="/pengaturan"
      class="ib"
      aria-label="Pengaturan dan akun"
      :aria-current="rute.path.startsWith('/pengaturan') ? 'page' : undefined"
    >
      <IkonGaris nama="atur" />
    </RouterLink>
  </div>
</template>

<style scoped>
.alat {
  display: flex;
  align-items: center;
  gap: 4px;
}
.ib {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
}
.ib[aria-current] {
  box-shadow: inset 0 -4px 0 currentColor;
}
.titik {
  position: absolute;
  top: 5px;
  right: 3px;
  min-width: 18px;
  padding: 0 4px;
  line-height: 18px;
  border-radius: 9px;
  background: var(--coral);
  color: var(--di-coral);
  font-size: 11px;
  font-weight: 600;
  text-align: center;
}
/* Di HP mode diganti lewat Pengaturan. */
@media (max-width: 700px) {
  .tema {
    display: none;
  }
}
</style>
