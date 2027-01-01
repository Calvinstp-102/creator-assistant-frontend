<script setup lang="ts">
// Halaman satu episode: kepala pita, empat tab, dan dialog ubah/hapus.
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import DialogHapus from '../../../global/components/DialogHapus.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import DialogEpisode from '../../rencana/components/DialogEpisode.vue'
import DrafKerangka from '../components/DrafKerangka.vue'
import DrafPaket from '../components/DrafPaket.vue'
import TabPersiapan from '../components/TabPersiapan.vue'
import TabSesudah from '../components/TabSesudah.vue'
import { angka } from '../../../global/format'
import { TAB, useEpisode } from '../useEpisode'

const {
  data,
  draf,
  keadaan,
  galatMuat,
  muat,
  dialog,
  mengirim,
  galatHapus,
  item,
  tab,
  keTab,
  entri,
  server,
  sisa,
  hariIni,
  tanda,
  keterangan,
  tandaiTerbit,
  hapus,
} = useEpisode()
</script>

<template>
  <main class="episode">
    <div v-if="keadaan !== 'ada' || !item" class="luar">
      <!-- Item sudah dibuang dari store selagi hapus belum selesai. -->
      <KeadaanMemuat v-if="mengirim">Menghapus episode...</KeadaanMemuat>
      <KeadaanMemuat v-else-if="keadaan === 'memuat'">Memuat episode...</KeadaanMemuat>
      <KotakKeadaan v-else-if="keadaan === 'gagal'" nada="gagal" judul="Episode gagal dimuat">
        <p role="alert">{{ galatMuat }}</p>
        <template #aksi>
          <button type="button" class="btn" data-aksi="ulang-episode" @click="muat">
            Coba lagi
          </button>
        </template>
      </KotakKeadaan>
      <KotakKeadaan v-else-if="keadaan === 'tidak-ada'" judul="Episode tidak ditemukan">
        <p>Mungkin sudah dihapus, atau alamatnya keliru.</p>
        <template #aksi>
          <RouterLink to="/kalender" class="btn utama">Buka Jadwal</RouterLink>
        </template>
      </KotakKeadaan>
    </div>

    <div v-else :key="item.id">
      <section class="pita" aria-labelledby="judul-episode">
        <div class="pad">
          <div class="antara">
            <RouterLink to="/kalender" class="balik">
              <span aria-hidden="true">‹</span> Jadwal
            </RouterLink>
            <div class="alat">
              <button
                v-if="item.status === 'ide' || item.status === 'dijadwalkan'"
                type="button"
                class="btn thin"
                data-aksi="panel-terbit"
                :disabled="data.sibuk"
                @click="tandaiTerbit"
              >
                Tandai terbit
              </button>
              <button
                type="button"
                class="btn thin"
                data-aksi="ubah-jadwal"
                @click="dialog = 'ubah'"
              >
                Ubah
              </button>
              <button
                type="button"
                class="btn thin"
                data-aksi="hapus-episode"
                @click="((galatHapus = ''), (dialog = 'hapus'))"
              >
                Hapus
              </button>
            </div>
          </div>
          <span v-if="tanda" class="tag" :class="tanda.nada">
            <span aria-hidden="true">{{ tanda.ikon }}</span> {{ tanda.teks }}
          </span>
          <h1 id="judul-episode" ref="judul" tabindex="-1">{{ item.judul }}</h1>
          <p class="sub">{{ keterangan }}</p>
        </div>
        <nav class="tab" aria-label="Bagian episode">
          <RouterLink
            v-for="([kunci, nama], n) in TAB"
            :key="kunci"
            :to="keTab(kunci)"
            replace
            :data-tab="kunci"
            :class="{ kini: tab === kunci }"
            :aria-current="tab === kunci ? 'step' : 'false'"
          >
            <span class="mono" aria-hidden="true">{{ n + 1 }}</span>
            {{ nama }}
          </RouterLink>
        </nav>
      </section>

      <div class="pad isi">
        <p v-if="data.galat" ref="kotakGalat" role="alert">{{ data.galat }}</p>

        <TabPersiapan v-show="tab === 'persiapan'" />

        <div v-if="entri" v-show="tab === 'kerangka' || tab === 'paket'">
          <KeadaanMemuat v-if="entri.keadaan.memuat">Memuat draf...</KeadaanMemuat>
          <KotakGagal
            v-if="entri.keadaan.galat"
            judul="Draf gagal dimuat"
            :pesan="entri.keadaan.galat"
            aksi="ulang-draf"
            @ulang="draf.muat(item.id)"
          />
          <template v-if="server">
            <p data-uji="kuota-draf" class="kecil">
              Sisa kuota (bersama Tanya): {{ sisa(server.kuota.harian) }} dari
              {{ angka(server.kuota.harian.batas) }} hari ini, {{ sisa(server.kuota.bulanan) }} dari
              {{ angka(server.kuota.bulanan.batas) }} bulan ini. Tiap draf memakai satu.
            </p>
            <p v-if="!server.tersedia" role="note">
              Draf baru belum bisa dibuat: kuota habis atau layanan AI belum siap.
            </p>
            <DrafKerangka v-show="tab === 'kerangka'" :id="item.id" :aktif="tab === 'kerangka'" />
            <DrafPaket v-show="tab === 'paket'" :id="item.id" :aktif="tab === 'paket'" />
          </template>
        </div>

        <TabSesudah v-show="tab === 'sesudah'" />
      </div>

      <DialogEpisode
        v-if="dialog === 'ubah'"
        :item="item"
        :hari-ini="hariIni"
        @tutup="dialog = undefined"
      />
      <DialogHapus
        v-else-if="dialog === 'hapus'"
        :judul="item.judul"
        :galat="galatHapus"
        :mengirim="mengirim"
        @batal="dialog = undefined"
        @hapus="hapus"
      />
    </div>
  </main>
</template>

<style scoped>
main.episode {
  max-width: none;
  padding: 0;
}
.luar,
.pad,
.tab {
  max-width: 1440px;
  margin: 0 auto;
  padding: 32px 56px;
}
.luar {
  padding-top: 24px;
}
.pita {
  /* Di atas pita gelap, garis dan teks memakai warna pita. */
  --ink: var(--tapeink);
  --hair: var(--tapeline);
  --bg: var(--tape);
  background: var(--tape);
  color: var(--tapeink);
  overflow-wrap: anywhere;
}
.pita .pad {
  padding-top: 16px;
  padding-bottom: 16px;
}
.antara {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-bottom: 0.75rem;
}
.balik {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  text-decoration: none;
}
.alat {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.tag.coral {
  background: var(--coral);
  color: var(--di-coral);
}
.tag.soft {
  background: var(--tapeline);
}
h1 {
  margin: 0.5rem 0 0.25rem;
  font-size: clamp(22px, 2.8vw, 34px);
}
.sub {
  margin: 0;
  color: var(--tapemut);
}
.tab {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding-top: 0;
  padding-bottom: 16px;
}
.tab a {
  display: flex;
  flex: 1 1 140px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 52px;
  border-radius: var(--sudut-kartu);
  background: var(--tapeline);
  text-decoration: none;
}
.tab a.kini {
  background: var(--lime);
  color: var(--di-terang);
  font-weight: 800;
}
.isi {
  overflow-wrap: anywhere;
}
@media (max-width: 700px) {
  .luar,
  .pad {
    padding-left: 14px;
    padding-right: 14px;
  }
  .tab {
    padding-left: 14px;
    padding-right: 14px;
  }
  .tab a {
    flex-basis: 40%;
  }
}
</style>
