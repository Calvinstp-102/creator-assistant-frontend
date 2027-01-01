<script setup lang="ts">
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import NavHalaman from '../../../global/components/NavHalaman.vue'
import { JENIS, useNotifikasi } from '../useNotifikasi'

const { data, galat, mengirim, waktu, isi, tandai } = useNotifikasi()
</script>

<template>
  <main :aria-busy="data.daftar.memuat">
    <h1>Notifikasi</h1>
    <p v-if="data.daftar.isi && data.daftar.isi.meta.kecukupan !== 'kosong'" class="redup">
      {{ data.belumDibaca }} belum dibaca
    </p>
    <p v-if="galat" role="alert">{{ galat }}</p>
    <KeadaanMemuat v-if="data.daftar.memuat">Memuat notifikasi...</KeadaanMemuat>
    <KotakGagal
      v-if="data.daftar.galat"
      judul="Notifikasi gagal dimuat"
      :pesan="data.daftar.galat"
      @ulang="data.muat"
    />

    <template v-if="data.daftar.isi">
      <KotakKeadaan
        v-if="data.daftar.isi.meta.kecukupan === 'kosong'"
        judul="Belum ada notifikasi."
      >
        <p>Tidak ada yang perlu dikabarkan.</p>
      </KotakKeadaan>
      <template v-else>
        <ul>
          <li
            v-for="n in data.daftar.isi.data.items"
            :key="n.id"
            :class="{ baru: n.dibaca_pada === null }"
          >
            <span class="penanda" aria-hidden="true" />
            <div class="badan">
              <div class="kop">
                <span class="mono redup">{{ JENIS[n.jenis] }} · {{ waktu(n.dibuat_pada) }}</span>
                <span v-if="n.dibaca_pada === null" class="tag lime">Belum dibaca</span>
              </div>
              <p class="teks">{{ isi(n).teks }}</p>
              <AsalYoutube v-if="n.jenis === 'tonggak_subscriber'" />
              <div class="tombol-baris">
                <RouterLink v-if="isi(n).tujuan" :to="isi(n).tujuan!" class="btn thin">{{
                  isi(n).tautan
                }}</RouterLink>
                <button
                  v-if="n.dibaca_pada === null"
                  type="button"
                  class="btn thin"
                  data-aksi="baca"
                  :disabled="mengirim"
                  @click="tandai(n.id)"
                >
                  Tandai dibaca
                </button>
              </div>
            </div>
          </li>
        </ul>
        <NavHalaman
          :halaman="data.daftar.isi.data.halaman"
          :total-halaman="data.daftar.isi.data.total_halaman"
          :total="data.daftar.isi.data.total"
          :sibuk="data.daftar.memuat"
          @ke="data.keHalaman"
        />
      </template>
    </template>
  </main>
</template>

<style scoped>
main {
  max-width: 860px;
  padding-top: 2.5rem;
}
.redup {
  color: var(--mut);
}
ul {
  list-style: none;
  padding: 0;
  border-top: 2px solid var(--ink);
}
li {
  display: flex;
  gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid var(--hair);
  overflow-wrap: anywhere;
}
.penanda {
  flex: none;
  width: 14px;
  height: 40px;
  border: 2px solid var(--hair);
}
.baru .penanda {
  background: var(--lime);
  border-color: var(--ink);
}
.badan {
  flex: 1;
  min-width: 0;
}
.kop {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  font-size: 12px;
}
.teks {
  font-size: 17px;
}
.baru .teks {
  font-weight: 600;
}
@media (max-width: 700px) {
  main {
    padding-top: 1.5rem;
  }
}
</style>
