<script setup lang="ts">
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import NavHalaman from '../../../global/components/NavHalaman.vue'
import { keteranganJadwal } from '../../../global/jadwal'
import DialogEpisode from '../../rencana/components/DialogEpisode.vue'
import TabEpisode from '../components/TabEpisode.vue'
import { useDaftarEpisode } from '../useDaftarEpisode'

const { data, menambah, hariIni, galatTahap, kelompok, tanda } = useDaftarEpisode()
</script>

<template>
  <main class="daftar-episode" :aria-busy="data.daftar.memuat">
    <div class="kepala">
      <h1>Episode</h1>
      <button type="button" class="btn go" data-aksi="baru" @click="menambah = true">
        <span aria-hidden="true">+</span> Episode baru
      </button>
    </div>
    <TabEpisode kini="episode" />

    <KeadaanMemuat v-if="data.daftar.memuat && !data.daftar.isi">Memuat episode...</KeadaanMemuat>
    <KotakGagal
      v-if="data.daftar.galat"
      judul="Episode gagal dimuat"
      :pesan="data.daftar.galat"
      @ulang="data.muat"
    />

    <template v-if="data.daftar.isi">
      <KotakKeadaan v-if="data.daftar.isi.meta.kecukupan === 'kosong'" judul="Belum ada episode">
        <p>Mulai dari satu ide, atau langsung buat episodenya.</p>
        <template #aksi>
          <button type="button" class="btn go" @click="menambah = true">Episode baru</button>
          <RouterLink to="/ide" class="btn thin">Lihat ide</RouterLink>
        </template>
      </KotakKeadaan>
      <template v-else>
        <div v-if="galatTahap" class="tahap-gagal">
          <p role="alert">Tahap episode gagal dimuat. {{ galatTahap }}</p>
          <button type="button" class="btn thin" data-aksi="ulang-tahap" @click="data.muatPapan">
            Coba lagi
          </button>
        </div>

        <section
          v-for="k in kelompok"
          :key="k.kunci"
          class="lembar"
          :data-kelompok="k.kunci"
          :aria-labelledby="`judul-${k.kunci}`"
        >
          <h2 :id="`judul-${k.kunci}`">{{ k.judul }}</h2>
          <ul>
            <li v-for="item in k.items" :key="item.id">
              <div>
                <b>{{ item.judul }}</b>
                <p class="redup">{{ keteranganJadwal(item) }}</p>
              </div>
              <span>
                <span class="tag" :class="tanda(item).nada">
                  <span aria-hidden="true">{{ tanda(item).ikon }}</span> {{ tanda(item).teks }}
                </span>
              </span>
              <RouterLink
                :to="`/episode/${item.id}`"
                class="btn thin"
                :aria-label="`${k.aksi}: ${item.judul}`"
              >
                {{ k.aksi }}
              </RouterLink>
            </li>
          </ul>
        </section>

        <NavHalaman
          :halaman="data.daftar.isi.data.halaman"
          :total-halaman="data.daftar.isi.data.total_halaman"
          :total="data.daftar.isi.data.total"
          :sibuk="data.daftar.memuat"
          @ke="data.keHalaman"
        />
      </template>
    </template>

    <DialogEpisode v-if="menambah" tanggal="" :hari-ini="hariIni" @tutup="menambah = false" />
  </main>
</template>

<style scoped>
.kepala h1 {
  margin: 0;
}
.lembar {
  margin-bottom: 24px;
  padding: 24px;
}
.tahap-gagal {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin-bottom: 1rem;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) 130px;
  align-items: center;
  gap: 6px 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--hair);
}
li:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}
li p {
  margin: 0;
}
.redup {
  color: var(--mut);
}
@container halaman (max-width: 700px) {
  .lembar {
    padding: 16px;
  }
  li {
    grid-template-columns: minmax(0, 1fr);
  }
  li .btn {
    justify-self: start;
  }
}
</style>
