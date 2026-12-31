<script setup lang="ts">
// Isi strip: judul dan sel tahap. Pembungkusnya (tombol atau tautan) milik pemakai.
import { tanggalPendek, type SelTahap } from '../jadwal'

defineProps<{ judul: string; sel: (SelTahap | null)[] }>()

const KETERANGAN = { ok: 'selesai', telat: 'lewat tenggat', kini: 'hari ini', biasa: '' }
</script>

<template>
  <b class="judul">{{ judul }}</b>
  <span class="sel">
    <template v-for="(s, i) in sel" :key="s?.kunci ?? i">
      <i v-if="s" :class="s.keadaan">
        {{ s.nama }}
        <small>{{ tanggalPendek(s.tanggal) }}</small>
        <span v-if="KETERANGAN[s.keadaan]" class="sr">, {{ KETERANGAN[s.keadaan] }}.</span>
      </i>
      <i v-else aria-hidden="true"></i>
    </template>
  </span>
</template>

<style scoped>
.judul {
  display: block;
  font: 600 1rem/1.2 var(--sempit);
  padding: 0.35rem 0.5rem;
  overflow-wrap: anywhere;
}
.sel {
  display: grid;
  grid-template-columns: var(--kol);
  border-top: 1px solid var(--garis);
  font: 0.82rem/1.2 var(--sempit);
}
i {
  font-style: normal;
  padding: 0.3rem 0.35rem;
  border-left: 1px solid var(--garis);
  min-width: 0;
  overflow: hidden;
}
i:first-child {
  border-left: 0;
}
small {
  display: block;
  font-size: 0.78rem;
}
.ok {
  background: var(--kertas2);
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}
.telat {
  background: var(--merah);
  color: #fff;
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
