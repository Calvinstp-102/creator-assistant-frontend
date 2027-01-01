<script setup lang="ts">
import DialogBingkai from '../../../global/components/DialogBingkai.vue'
import DialogHapus from '../../../global/components/DialogHapus.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import NavHalaman from '../../../global/components/NavHalaman.vue'
import { angka, NAMA_STATUS_IDE } from '../../../global/format'
import TabEpisode from '../components/TabEpisode.vue'
import { useIde } from '../useIde'

const {
  data,
  adaTanya,
  form,
  diubah,
  akanDihapus,
  dijadikan,
  jadwal,
  mengirim,
  galat,
  berhasilJadi,
  waktu,
  items,
  semua,
  batal,
  ubah,
  jalankan,
  simpan,
  mintaHapus,
  hapus,
  mulaiJadikan,
  jadikan,
  bahas,
} = useIde()
</script>

<template>
  <main class="ide">
    <TabEpisode kini="ide" />
    <div class="dua">
      <div class="kiri">
        <div>
          <h1>Ide</h1>
          <p class="redup">Simpan dulu, rapikan nanti.</p>
        </div>
        <form class="catat" @submit.prevent="simpan">
          <h2 v-if="diubah !== null">Ubah ide</h2>
          <div class="bidang">
            <label for="ide-judul">Judul ide</label>
            <input
              id="ide-judul"
              ref="isianJudul"
              v-model="form.judul"
              name="judul"
              maxlength="200"
              required
              placeholder="Ide apa yang lewat di kepala?"
              aria-describedby="batas-judul"
            />
            <small id="batas-judul">Maksimal 200 huruf</small>
          </div>
          <div class="bidang">
            <label for="ide-catatan">Catatan</label>
            <textarea
              id="ide-catatan"
              v-model="form.catatan"
              name="catatan"
              maxlength="2000"
              rows="5"
              aria-describedby="batas-catatan"
            ></textarea>
            <small id="batas-catatan">Maksimal 2.000 huruf</small>
          </div>
          <button type="submit" class="btn solid" :disabled="mengirim">Simpan ide</button>
          <button
            v-if="diubah !== null"
            type="button"
            class="btn thin"
            data-aksi="batal-ubah"
            @click="batal"
          >
            Batal
          </button>
        </form>
      </div>

      <section aria-label="Bank ide" :aria-busy="data.daftar.memuat">
        <p v-if="galat && !akanDihapus && !dijadikan" role="alert">{{ galat }}</p>
        <p v-if="berhasilJadi" role="status">
          Episode dibuat. <RouterLink to="/kalender">Buka Jadwal</RouterLink>
        </p>
        <p v-if="data.daftar.memuat" role="status">Memuat ide...</p>
        <KotakKeadaan v-if="data.daftar.galat" nada="gagal" judul="Ide gagal dimuat">
          <p role="alert">{{ data.daftar.galat }}</p>
          <template #aksi>
            <button type="button" class="btn" data-aksi="ulang" @click="data.muat">
              Coba lagi
            </button>
          </template>
        </KotakKeadaan>

        <KotakKeadaan v-if="semua === 0" judul="Bank ide kosong">
          <p>Simpan satu yang lewat di kepala.</p>
        </KotakKeadaan>
        <template v-else-if="data.jumlah">
          <div class="seg" role="group" aria-label="Saring ide">
            <button
              type="button"
              data-aksi="tab-aktif"
              :aria-pressed="data.status === 'aktif'"
              @click="data.pilihStatus('aktif')"
            >
              Aktif ({{ angka(data.jumlah.aktif) }})
            </button>
            <button
              type="button"
              data-aksi="tab-arsip"
              :aria-pressed="data.status === 'arsip'"
              @click="data.pilihStatus('arsip')"
            >
              Arsip ({{ angka(data.jumlah.arsip) }})
            </button>
          </div>
          <template v-if="data.daftar.isi">
            <p v-if="semua === 1" class="redup">Baru satu ide tersimpan.</p>
            <p v-if="!items.length" class="redup">
              {{ data.status === 'aktif' ? 'Tidak ada ide aktif.' : 'Arsip kosong.' }}
            </p>
            <ul>
              <li
                v-for="ide in items"
                :key="ide.id"
                :class="{ diarsip: ide.status !== 'aktif' }"
                :data-ide="ide.id"
              >
                <h3 :class="{ wide: ide.status === 'aktif' }">
                  <span v-if="ide.status !== 'aktif'" class="tag soft">
                    {{ ide.status === 'arsip' ? 'Di arsip' : NAMA_STATUS_IDE[ide.status] }}
                  </span>
                  {{ ide.judul }}
                </h3>
                <p v-if="ide.catatan" class="catatan">{{ ide.catatan }}</p>
                <p class="redup kecil">Terakhir disentuh {{ waktu(ide.disentuh_pada) }}.</p>
                <div class="tombol-baris">
                  <template v-if="ide.status === 'aktif'">
                    <button
                      type="button"
                      class="btn go"
                      data-aksi="jadikan"
                      :disabled="mengirim"
                      @click="mulaiJadikan(ide)"
                    >
                      Jadikan episode
                    </button>
                  </template>
                  <button
                    v-else-if="ide.status === 'arsip'"
                    type="button"
                    class="btn thin"
                    data-aksi="aktifkan"
                    :disabled="mengirim"
                    @click="jalankan(() => data.ubah(ide.id, { status: 'aktif' }))"
                  >
                    Aktifkan lagi
                  </button>
                  <button
                    v-if="adaTanya"
                    type="button"
                    class="btn"
                    :class="{ thin: ide.status !== 'aktif' }"
                    data-aksi="bahas"
                    @click="bahas(ide)"
                  >
                    Bahas di Tanya
                  </button>
                  <button
                    type="button"
                    class="btn thin"
                    data-aksi="ubah"
                    :disabled="mengirim"
                    @click="ubah(ide)"
                  >
                    Ubah
                  </button>
                  <button
                    v-if="ide.status === 'aktif'"
                    type="button"
                    class="btn thin"
                    data-aksi="arsip"
                    :disabled="mengirim"
                    @click="jalankan(() => data.ubah(ide.id, { status: 'arsip' }))"
                  >
                    Arsipkan
                  </button>
                  <button
                    type="button"
                    class="btn bahaya"
                    data-aksi="hapus"
                    :disabled="mengirim"
                    @click="mintaHapus(ide)"
                  >
                    Hapus
                  </button>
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
      </section>
    </div>

    <DialogHapus
      v-if="akanDihapus"
      :judul="akanDihapus.judul"
      kepala="Hapus ide?"
      tombol="Hapus ide"
      :galat="galat"
      :mengirim="mengirim"
      @batal="akanDihapus = undefined"
      @hapus="hapus"
    >
      "{{ akanDihapus.judul }}" akan dihapus. Tidak bisa dibatalkan.
    </DialogHapus>
    <DialogBingkai
      v-else-if="dijadikan"
      judul="Jadikan episode"
      @tutup="mengirim || (dijadikan = undefined)"
    >
      <form @submit.prevent="jadikan">
        <p>{{ dijadikan.judul }}</p>
        <label class="bidang">
          Tanggal (opsional)
          <input v-model="jadwal" name="jadwal" type="date" data-fokus />
        </label>
        <p v-if="galat" role="alert">{{ galat }}</p>
        <div class="aksi-dialog">
          <button
            type="button"
            class="btn thin"
            :disabled="mengirim"
            @click="dijadikan = undefined"
          >
            Batal
          </button>
          <button type="submit" class="btn go" :disabled="mengirim">Jadikan episode</button>
        </div>
      </form>
    </DialogBingkai>
  </main>
</template>

<style scoped>
.dua {
  display: flex;
  align-items: flex-start;
  gap: 56px;
}
.kiri {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 340px;
  flex: none;
}
section {
  flex: 1;
  min-width: 0;
}
h1 {
  margin: 0;
}
.redup {
  color: var(--mut);
}
.catat {
  padding: 20px;
  background: var(--paper);
  border-top: 10px solid var(--lime);
  border-radius: var(--sudut-kartu);
  box-shadow: var(--bayang);
}
.catat h2 {
  margin-top: 0;
}
.catat small {
  font-weight: 400;
}
.catat .btn {
  width: 100%;
  margin-top: 4px;
}
.btn.solid:not(:disabled) {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--bg);
}
.seg {
  margin-bottom: 16px;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
li {
  padding: 18px 0;
  border-top: 2px solid var(--ink);
  overflow-wrap: anywhere;
}
li.diarsip {
  border-top: 2px dashed var(--mut);
}
li h3 {
  margin: 0;
}
li.diarsip h3 {
  font-size: 1rem;
}
.catatan {
  white-space: pre-wrap;
  color: var(--mut);
}
@container halaman (max-width: 900px) {
  .dua {
    flex-direction: column;
    align-items: stretch;
    gap: 24px;
  }
  .kiri {
    width: auto;
  }
}
</style>
