<script setup lang="ts">
// Kelola modul dan menu untuk semua akun; hanya pengelola.
import DialogHapus from '../../../global/components/DialogHapus.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import BarisMenu from '../components/BarisMenu.vue'
import FormMenu from '../components/FormMenu.vue'
import FormModul from '../components/FormModul.vue'
import { useKelola } from '../useKelola'

const {
  modul,
  menu,
  muatModul,
  muatMenu,
  daftarModul,
  daftarMenu,
  kepala,
  dialog,
  mengirim,
  galat,
  kabar,
  galatMenuSaya,
  segarkanMenuSaya,
  buka,
  tutup,
  simpanModul,
  hapusModul,
  simpanMenu,
  hapusMenu,
  aturModul,
  aturMenu,
  pindah,
  tanpaHalaman,
  menuTanpaHalaman,
  namaModul,
} = useKelola()
</script>

<template>
  <main :aria-busy="mengirim">
    <div class="kepala">
      <div>
        <h1>Kelola modul dan menu</h1>
        <p class="redup">
          Berlaku untuk semua akun. Mematikan modul tidak menghapus data siapa pun.
        </p>
      </div>
      <RouterLink to="/pengaturan" class="btn thin">Kembali ke Pengaturan</RouterLink>
    </div>

    <p v-if="galat && !dialog" role="alert">{{ galat }}</p>
    <p class="kabar" :class="{ sr: !kabar }" role="status">{{ kabar }}</p>
    <div v-if="galatMenuSaya" class="gagal-segar">
      <p role="alert">Tersimpan, tetapi menu di layarmu belum diperbarui. {{ galatMenuSaya }}</p>
      <button type="button" data-aksi="ulang-menu-saya" @click="segarkanMenuSaya">Coba lagi</button>
    </div>

    <section aria-labelledby="judul-kelola-modul" data-bagian="kelola-modul">
      <div class="kepala">
        <h2 id="judul-kelola-modul">Modul</h2>
        <button
          type="button"
          class="btn go"
          data-aksi="tambah-modul"
          @click="buka({ jenis: 'modul' })"
        >
          + Tambah modul
        </button>
      </div>
      <KeadaanMemuat v-if="modul.memuat && !modul.isi">Memuat modul...</KeadaanMemuat>
      <KotakGagal
        v-if="modul.galat"
        judul="Modul gagal dimuat"
        :pesan="modul.galat"
        aksi="ulang-kelola-modul"
        @ulang="muatModul"
      />
      <ul>
        <li v-for="m in daftarModul" :key="m.id" class="baris" :data-modul="m.kode">
          <div class="nama">
            <b>{{ m.nama }}</b>
            <small>
              {{ m.kode }}<template v-if="m.butuh"> · butuh modul {{ namaModul(m.butuh) }}</template
              ><template v-if="m.wajib"> · wajib</template>
            </small>
            <span v-if="tanpaHalaman(m)" class="tag coral">Halaman belum ada</span>
          </div>
          <label class="sakelar">
            <span class="sr">Nyalakan modul {{ m.nama }} untuk semua akun</span>
            <span class="keadaan-sakelar" aria-hidden="true">{{ m.aktif ? 'Nyala' : 'Mati' }}</span>
            <input
              type="checkbox"
              role="switch"
              data-aksi="modul-aktif"
              :checked="m.aktif"
              :disabled="m.wajib"
              @change="aturModul(m, $event)"
            />
          </label>
          <div class="aksi">
            <button
              type="button"
              data-aksi="ubah-modul"
              :aria-label="`Ubah nama modul ${m.nama}`"
              @click="buka({ jenis: 'modul', modul: m })"
            >
              Ubah
            </button>
            <button
              v-if="!m.bawaan"
              type="button"
              class="bahaya"
              data-aksi="hapus-modul"
              :aria-label="`Hapus modul ${m.nama}`"
              @click="buka({ jenis: 'hapus-modul', modul: m })"
            >
              Hapus
            </button>
          </div>
        </li>
      </ul>
    </section>

    <section aria-labelledby="judul-kelola-menu" data-bagian="kelola-menu">
      <div class="kepala">
        <h2 id="judul-kelola-menu">Menu</h2>
        <button
          type="button"
          class="btn go"
          data-aksi="tambah-menu"
          @click="buka({ jenis: 'menu', induk: null, berisi: false })"
        >
          + Tambah menu
        </button>
      </div>
      <KeadaanMemuat v-if="menu.memuat && !menu.isi">Memuat menu...</KeadaanMemuat>
      <KotakGagal
        v-if="menu.galat"
        judul="Menu gagal dimuat"
        :pesan="menu.galat"
        aksi="ulang-kelola-menu"
        @ulang="muatMenu"
      />
      <p v-if="menu.isi && !daftarMenu.length">Belum ada menu.</p>
      <ul>
        <li v-for="(m, i) in daftarMenu" :key="m.id">
          <BarisMenu
            :menu="m"
            :nama-modul="namaModul(m.modul)"
            :tanpa-halaman="menuTanpaHalaman(m)"
            :pertama="i === 0"
            :terakhir="i === daftarMenu.length - 1"
            @pindah="(langkah) => pindah(daftarMenu, i, langkah, null)"
            @atur="(peristiwa) => aturMenu(m, peristiwa)"
            @ubah="buka({ jenis: 'menu', menu: m, induk: null, berisi: m.anak.length > 0 })"
            @hapus="buka({ jenis: 'hapus-menu', menu: m, anak: m.anak.length })"
          />
          <ul v-if="m.alamat === null" class="anak">
            <li v-for="(a, j) in m.anak" :key="a.id">
              <BarisMenu
                :menu="a"
                :nama-modul="namaModul(a.modul)"
                :tanpa-halaman="menuTanpaHalaman(a)"
                :pertama="j === 0"
                :terakhir="j === m.anak.length - 1"
                @pindah="(langkah) => pindah(m.anak, j, langkah, m.id)"
                @atur="(peristiwa) => aturMenu(a, peristiwa)"
                @ubah="buka({ jenis: 'menu', menu: a, induk: m.id, berisi: false })"
                @hapus="buka({ jenis: 'hapus-menu', menu: a, anak: 0 })"
              />
            </li>
            <li>
              <p v-if="!m.anak.length" class="redup">
                Belum ada sub menu, jadi kelompok ini belum tampil.
              </p>
              <button
                type="button"
                data-aksi="tambah-sub"
                :aria-label="`Tambah sub menu di ${m.nama}`"
                @click="buka({ jenis: 'menu', induk: m.id, berisi: false })"
              >
                + Sub menu
              </button>
            </li>
          </ul>
        </li>
      </ul>
    </section>

    <FormModul
      v-if="dialog?.jenis === 'modul'"
      :modul="dialog.modul"
      :galat="galat"
      :mengirim="mengirim"
      @tutup="tutup"
      @simpan="(isi) => dialog?.jenis === 'modul' && simpanModul(isi, dialog.modul)"
    />
    <FormMenu
      v-else-if="dialog?.jenis === 'menu'"
      :menu="dialog.menu"
      :induk="dialog.induk"
      :berisi="dialog.berisi"
      :kepala="kepala"
      :modul="daftarModul"
      :galat="galat"
      :mengirim="mengirim"
      @tutup="tutup"
      @simpan="(isi) => dialog?.jenis === 'menu' && simpanMenu(isi, dialog.menu?.id)"
    />
    <DialogHapus
      v-else-if="dialog?.jenis === 'hapus-modul'"
      :judul="dialog.modul.nama"
      kepala="Hapus modul?"
      tombol="Hapus modul"
      :galat="galat"
      :mengirim="mengirim"
      @batal="tutup"
      @hapus="dialog?.jenis === 'hapus-modul' && hapusModul(dialog.modul)"
    >
      "{{ dialog.modul.nama }}" dihapus untuk semua akun, beserta menunya dan pilihan nyala/mati
      pengguna. Tidak bisa dibatalkan.
    </DialogHapus>
    <DialogHapus
      v-else-if="dialog?.jenis === 'hapus-menu'"
      :judul="dialog.menu.nama"
      kepala="Hapus menu?"
      tombol="Hapus menu"
      :galat="galat"
      :mengirim="mengirim"
      @batal="tutup"
      @hapus="dialog?.jenis === 'hapus-menu' && hapusMenu(dialog.menu)"
    >
      "{{ dialog.menu.nama }}" dihapus dari menu semua akun<template v-if="dialog.anak">
        beserta {{ dialog.anak }} sub menunya</template
      >. Halaman dan datanya tidak ikut terhapus. Tidak bisa dibatalkan.
    </DialogHapus>
  </main>
</template>

<style scoped src="../components/sakelar.css"></style>
<style scoped src="../components/kelola.css"></style>
<style scoped>
section {
  margin-bottom: 2.5rem;
}
section > .kepala {
  align-items: center;
}
h2 {
  margin: 0;
}
.redup {
  color: var(--mut);
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.anak {
  padding-left: clamp(14px, 4vw, 32px);
}
.anak > li:last-child {
  padding: 10px 0;
}
.gagal-segar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}
</style>
