<script setup lang="ts">
import DialogEpisode from '../components/DialogEpisode.vue'
import KalenderBulan from '../components/KalenderBulan.vue'
import PapanMinggu from '../components/PapanMinggu.vue'
import DialogHapus from '../../../global/components/DialogHapus.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import NavHalaman from '../../../global/components/NavHalaman.vue'
import { NAMA_STATUS } from '../../../global/format'
import { bulanMinggu } from '../../../global/jadwal'
import { useKalender } from '../useKalender'

const {
  data,
  dialog,
  mengirim,
  galat,
  hariIni,
  belumBerjadwal,
  berjadwal,
  acara,
  momen,
  halamanEpisode,
  adaEpisode,
  detail,
  tambah,
  ubah,
  mintaHapus,
  tutupDialog,
  pindah,
  jalankan,
  hapus,
  keterangan,
} = useKalender()
</script>

<template>
  <main>
    <PapanMinggu
      v-if="data.awalPapan"
      ref="papan"
      :awal="data.awalPapan"
      :hari-ini="hariIni"
      :acara="acara"
      :momen="momen"
      :target="data.papan.isi?.data.target ?? null"
      :memuat="data.papan.memuat"
      :galat="data.papan.galat"
      :terpotong="data.papan.isi?.data.terpotong ?? false"
      @pindah="pindah"
      @tambah="tambah"
      @buka="detail"
      @ulang="data.muatPapan"
    />

    <template v-if="data.tunggakan.galat">
      <p role="alert">Episode yang lewat tenggat gagal dimuat. {{ data.tunggakan.galat }}</p>
      <button type="button" data-aksi="ulang-tunggakan" @click="data.muatPapan">Coba lagi</button>
    </template>
    <p v-if="data.tunggakan.isi?.data.terpotong" role="status">
      Lebih dari 50 episode lewat tenggat, hanya 50 yang diambil.
    </p>

    <KalenderBulan
      v-if="data.awalPapan && !data.papan.galat"
      :bulan="bulanMinggu(data.awalPapan)"
      :hari-ini="hariIni"
      :acara="acara"
      :momen="momen"
      :aria-busy="data.papan.memuat"
      @pindah="pindah"
    />

    <section aria-labelledby="judul-daftar" :aria-busy="data.daftar.memuat">
      <h2 id="judul-daftar" ref="judulEpisode" tabindex="-1">Episode</h2>
      <p v-if="data.daftar.memuat" role="status">Memuat episode...</p>
      <KotakKeadaan v-if="data.daftar.galat" nada="gagal" judul="Daftar episode gagal dimuat">
        <p role="alert">{{ data.daftar.galat }}</p>
        <template #aksi>
          <button type="button" class="btn" data-aksi="ulang" @click="data.muat">Coba lagi</button>
        </template>
      </KotakKeadaan>

      <template v-if="data.daftar.isi">
        <KotakKeadaan v-if="data.daftar.isi.meta.kecukupan === 'kosong'" judul="Belum ada episode.">
          <p>Mulai dari satu episode, atau susun rencana minggu depan.</p>
          <template #aksi>
            <button type="button" class="btn utama" @click="tambah('')">Episode baru</button>
          </template>
        </KotakKeadaan>
        <template v-else>
          <p v-if="!berjadwal.length">
            Episode di halaman ini belum bertanggal, ada di Potongan lepas di bawah.
          </p>
          <ul class="baris-episode">
            <li v-for="item in berjadwal" :key="item.id">
              <div class="nama">
                <RouterLink
                  v-if="adaEpisode"
                  class="judul"
                  data-aksi="detail"
                  :to="halamanEpisode(item)"
                >
                  {{ item.judul }}
                </RouterLink>
                <span v-else class="judul">{{ item.judul }}</span>
                <span class="redup">{{ keterangan(item) }}</span>
              </div>
              <span class="tag" :class="item.status === 'terbit' ? 'ink' : 'soft'">
                <span v-if="item.status === 'terbit'" aria-hidden="true">✓</span>
                <span v-if="item.status === 'batal'" aria-hidden="true">✕</span>
                {{ NAMA_STATUS[item.status] }}
              </span>
              <div class="aksi">
                <button
                  v-if="item.status === 'ide' || item.status === 'dijadwalkan'"
                  type="button"
                  class="btn thin"
                  data-aksi="terbit"
                  :disabled="mengirim"
                  @click="jalankan(item.id, () => data.ubah(item.id, { status: 'terbit' }))"
                >
                  Tandai terbit
                </button>
                <button
                  type="button"
                  class="btn thin"
                  data-aksi="ubah"
                  :disabled="mengirim"
                  @click="ubah(item)"
                >
                  Ubah
                </button>
                <button
                  type="button"
                  class="btn bahaya"
                  data-aksi="hapus"
                  :disabled="mengirim"
                  @click="mintaHapus(item)"
                >
                  Hapus
                </button>
              </div>
              <p v-if="galat?.di === item.id" role="alert">{{ galat.pesan }}</p>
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
    </section>

    <section v-if="belumBerjadwal.length" aria-labelledby="judul-lepas">
      <h2 id="judul-lepas">Potongan lepas · belum berjadwal</h2>
      <ul class="baris-episode">
        <li v-for="item in belumBerjadwal" :key="item.id">
          <div class="nama">
            <RouterLink
              v-if="adaEpisode"
              class="judul"
              data-aksi="belum-berjadwal"
              :to="halamanEpisode(item)"
            >
              {{ item.judul }}
            </RouterLink>
            <span v-else class="judul">{{ item.judul }}</span>
            <span class="redup">{{ NAMA_STATUS[item.status] }}, belum ada tanggal</span>
          </div>
          <div class="aksi">
            <button
              v-if="item.status === 'ide' || item.status === 'dijadwalkan'"
              type="button"
              class="btn thin"
              data-aksi="terbit"
              :disabled="mengirim"
              @click="jalankan(item.id, () => data.ubah(item.id, { status: 'terbit' }))"
            >
              Tandai terbit
            </button>
            <button
              type="button"
              class="btn thin"
              data-aksi="ubah"
              :disabled="mengirim"
              @click="ubah(item)"
            >
              Ubah
            </button>
            <button
              type="button"
              class="btn thin"
              data-aksi="beri-tanggal"
              :disabled="mengirim"
              @click="ubah(item, true)"
            >
              Beri tanggal
            </button>
            <button
              type="button"
              class="btn bahaya"
              data-aksi="hapus-lepas"
              :disabled="mengirim"
              @click="mintaHapus(item)"
            >
              Hapus
            </button>
          </div>
          <p v-if="galat?.di === item.id" role="alert">{{ galat.pesan }}</p>
        </li>
      </ul>
    </section>

    <DialogEpisode
      v-if="dialog?.jenis === 'baru'"
      :tanggal="dialog.tanggal"
      :hari-ini="hariIni"
      @tutup="tutupDialog"
    />
    <DialogEpisode
      v-else-if="dialog?.jenis === 'ubah'"
      :key="dialog.item.id"
      :item="dialog.item"
      :beri-tanggal="dialog.beriTanggal"
      :hari-ini="hariIni"
      @tutup="tutupDialog"
    />
    <DialogHapus
      v-else-if="dialog?.jenis === 'hapus'"
      :judul="dialog.item.judul"
      :galat="galat?.di === 'hapus' ? galat.pesan : ''"
      :mengirim="mengirim"
      @batal="tutupDialog"
      @hapus="hapus(dialog.item.id)"
    />
  </main>
</template>

<style scoped>
@media (min-width: 1101px) {
  main {
    padding: 40px 56px;
  }
}
section {
  margin-top: 2rem;
}
main > section:first-child {
  margin-top: 0;
}
h2 {
  font-size: 19px;
}
.redup {
  color: var(--mut);
}
.baris-episode {
  list-style: none;
  padding: 0;
  margin: 0;
}
.baris-episode li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1rem;
  padding: 14px 0;
  border-top: 1px solid var(--hair);
}
.nama {
  display: flex;
  flex: 1 1 18rem;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  overflow-wrap: anywhere;
}
.judul {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-weight: 800;
  text-decoration: none;
}
.aksi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.baris-episode [role='alert'] {
  width: 100%;
}
</style>
