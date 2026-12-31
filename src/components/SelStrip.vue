<script setup lang="ts">
// Isi strip: judul, status, dan sel tahap. Pembungkusnya (tombol atau tautan) milik pemakai.
import { tanggalPendek, type SelTahap } from '../jadwal'

defineProps<{ judul: string; status: string; sel: SelTahap[][] }>()

const KETERANGAN = {
  ok: 'selesai',
  telat: 'lewat tenggat',
  kini: 'hari ini',
  batal: 'dibatalkan',
  biasa: '',
}
</script>

<template>
  <b class="judul">
    {{ judul }}
    <small class="status"
      ><span class="sr">Status </span>{{ status }}<span class="sr">.</span></small
    >
  </b>
  <span class="sel">
    <span
      v-for="(kolom, i) in sel"
      :key="kolom[0]?.kunci ?? `isi-${i}`"
      class="kolom"
      :class="{ tumpuk: kolom.length > 1 }"
      :aria-hidden="kolom.length ? undefined : true"
    >
      <i v-for="s in kolom" :key="s.kunci" :class="s.keadaan">
        {{ s.nama }}
        <small>{{ tanggalPendek(s.tanggal) }}</small>
        <span v-if="KETERANGAN[s.keadaan]" class="sr">, {{ KETERANGAN[s.keadaan] }}.</span>
      </i>
    </span>
  </span>
</template>

<style scoped>
.judul {
  display: block;
  font: 600 1rem/1.2 var(--sempit);
  padding: 0.35rem 0.5rem;
  overflow-wrap: anywhere;
}
.status {
  font-weight: normal;
  margin-left: 0.35rem;
}
.sel {
  display: grid;
  grid-template-columns: var(--kol);
  border-top: 1px solid var(--garis);
  font: 0.82rem/1.2 var(--sempit);
}
.kolom {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border-left: 1px solid var(--garis);
}
.kolom:first-child {
  border-left: 0;
}
i {
  flex: 1;
  font-style: normal;
  padding: 0.3rem 0.15rem;
  min-width: 0;
  overflow: hidden;
}
i + i {
  border-top: 1px solid var(--garis);
}
i small {
  display: block;
  font-size: 0.78rem;
}
.ok {
  background: var(--kertas2);
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}
.batal {
  background: var(--kertas2);
  color: var(--redup);
  font-style: italic;
}
.telat {
  background: var(--merah);
  color: var(--bg);
  font-weight: 600;
}
.kini {
  background: var(--kopi);
  color: var(--kertas);
  font-weight: 600;
}
.telat small,
.kini small {
  color: inherit;
}
</style>
