<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import NavHalaman from '../components/NavHalaman.vue'
import { angka, waktuZona } from '../format'
import { useAkunStore } from '../stores/akun'
import { useChatStore, type GalatChat } from '../stores/chat'

const MAKS = 1000
const PESAN_GALAT: Record<string, string> = {
  kuota_habis:
    'Kuota pesan sudah habis. Kuota harian terisi lagi besok, kuota bulanan bulan depan.',
  batas_biaya: 'Batas biaya AI bulan ini sudah tercapai, jadi chat belum bisa menjawab.',
  ai_tidak_tersedia: 'Layanan AI sedang tidak tersedia. Coba lagi nanti.',
  tanpa_kanal: 'Belum ada kanal YouTube yang tersambung.',
  batas_waktu:
    'Jawaban terlalu lama. Pertanyaan mungkin tetap tersimpan; periksa pesan di atas sebelum mengirim lagi.',
}
/** Menurut kontrak, pada galat ini pertanyaan tidak disimpan. */
const TIDAK_TERSIMPAN = ['kuota_habis', 'batas_biaya', 'ai_tidak_tersedia']

const data = useChatStore()
const akun = useAkunStore()
const konfirmasi = ref<number>()

const teks = computed({
  get: () => (data.dipilih === null ? data.titipan : (data.draf[data.dipilih] ?? '')),
  set: (nilai: string) => {
    if (data.dipilih === null) data.titipan = nilai
    else data.draf[data.dipilih] = nilai
  },
})
const kuota = computed(() => data.kuota.isi?.data)
const memproses = computed(() => data.mengirim !== null && data.mengirim === data.dipilih)
const tertutup = computed(() => kuota.value?.tersedia === false)
const bolehKirim = computed(
  () => data.mengirim === null && !tertutup.value && teks.value.trim() !== '',
)
const galatKirim = computed(() =>
  data.dipilih === null ? undefined : data.galatKirim[data.dipilih],
)

const sisa = (h: { terpakai: number; batas: number }) => angka(Math.max(0, h.batas - h.terpakai))
const judul = (nilai: string | null) => nilai ?? 'Percakapan baru'
const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu)
const sel = (nilai: string | number | null) => (typeof nilai === 'string' ? nilai : angka(nilai))

function uraian(galat: GalatChat): string {
  const isi = PESAN_GALAT[galat.kode] ?? galat.pesan
  return TIDAK_TERSIMPAN.includes(galat.kode) ? `${isi} Pertanyaan belum terkirim.` : isi
}

function kirim() {
  if (!bolehKirim.value) return
  void (data.dipilih === null ? data.kirimTitipan() : data.kirim())
}

async function hapus(id: number) {
  if (await data.hapus(id)) konfirmasi.value = undefined
}

onMounted(data.segarkan)
</script>

<template>
  <main>
    <h1>Chat</h1>

    <p v-if="data.kuota.galat" role="alert">
      {{ data.kuota.galat }}
      <button type="button" data-aksi="ulang-kuota" @click="data.muatKuota">Coba lagi</button>
    </p>
    <p v-else-if="kuota" data-uji="kuota">
      Sisa kuota: {{ sisa(kuota.harian) }} dari {{ angka(kuota.harian.batas) }} pesan hari ini,
      {{ sisa(kuota.bulanan) }} dari {{ angka(kuota.bulanan.batas) }} bulan ini.
    </p>
    <p v-else role="status">Memuat kuota...</p>

    <p v-if="data.galatAksi" role="alert">
      {{ uraian(data.galatAksi) }}
      <RouterLink v-if="data.galatAksi.kode === 'tanpa_kanal'" to="/kanal">
        Sambungkan kanal
      </RouterLink>
    </p>

    <div class="kolom">
      <section class="daftar" aria-labelledby="judul-daftar" :aria-busy="data.daftar.memuat">
        <h2 id="judul-daftar">Percakapan</h2>
        <button type="button" data-aksi="buat" :disabled="data.sibuk" @click="data.buat">
          Percakapan baru
        </button>
        <p v-if="data.daftar.memuat" role="status">Memuat percakapan...</p>
        <template v-if="data.daftar.galat">
          <p role="alert">{{ data.daftar.galat }}</p>
          <button type="button" data-aksi="ulang" @click="data.muatDaftar">Coba lagi</button>
        </template>

        <template v-if="data.daftar.isi">
          <p v-if="data.daftar.isi.meta.kecukupan === 'kosong'">Belum ada percakapan.</p>
          <template v-else>
            <ul>
              <li v-for="item in data.daftar.isi.data.items" :key="item.id">
                <button
                  type="button"
                  class="judul"
                  data-aksi="buka"
                  :aria-current="data.dipilih === item.id ? 'true' : undefined"
                  @click="data.pilih(item.id)"
                >
                  {{ judul(item.judul) }}
                </button>
                <small>{{ waktu(item.diperbarui_pada) }}</small>
                <div v-if="konfirmasi === item.id">
                  <p>Hapus "{{ judul(item.judul) }}" beserta pesannya? Kuota tidak kembali.</p>
                  <button
                    type="button"
                    data-aksi="ya"
                    :disabled="data.sibuk"
                    @click="hapus(item.id)"
                  >
                    Ya, hapus
                  </button>
                  <button type="button" :disabled="data.sibuk" @click="konfirmasi = undefined">
                    Batal
                  </button>
                </div>
                <button
                  v-else
                  type="button"
                  data-aksi="hapus"
                  :aria-label="`Hapus ${judul(item.judul)}`"
                  :disabled="data.sibuk || data.mengirim === item.id"
                  @click="konfirmasi = item.id"
                >
                  Hapus
                </button>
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

      <section class="obrolan" aria-labelledby="judul-pesan" :aria-busy="data.pesan.memuat">
        <h2 id="judul-pesan">Pesan</h2>
        <p v-if="data.dipilih === null && !data.titipan">Pilih percakapan atau buat yang baru.</p>
        <p v-else-if="data.dipilih === null">
          Pertanyaan belum dikirim. Tekan Kirim untuk memulai percakapan baru, atau pilih
          percakapan.
        </p>
        <template v-if="data.dipilih !== null">
          <p v-if="data.pesan.memuat" role="status">Memuat pesan...</p>
          <template v-if="data.pesan.galat">
            <p role="alert">{{ data.pesan.galat }}</p>
            <button type="button" data-aksi="ulang-pesan" @click="data.muatPesan">Coba lagi</button>
          </template>

          <div role="log" aria-label="Isi percakapan">
            <template v-if="data.pesan.isi">
              <p v-if="!data.pesan.isi.data.items.length">
                Belum ada pesan. Tanyakan tentang kanal atau video Anda.
              </p>
              <article v-for="p in data.pesan.isi.data.items" :key="p.id" :class="p.peran">
                <h3>
                  {{ p.peran === 'pengguna' ? 'Anda' : 'Asisten' }}
                  <small>{{ waktu(p.dibuat_pada) }}</small>
                </h3>
                <p class="isi">{{ p.isi }}</p>
                <div
                  v-for="(tabel, i) in p.data_mentah ?? []"
                  :key="i"
                  class="geser"
                  tabindex="0"
                  role="region"
                  :aria-label="tabel.judul"
                >
                  <table>
                    <caption>
                      {{
                        tabel.judul
                      }}
                    </caption>
                    <thead>
                      <tr>
                        <th v-for="(k, j) in tabel.kolom" :key="j" scope="col">{{ k }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(baris, j) in tabel.baris" :key="j">
                        <td v-for="(nilai, n) in baris" :key="n">{{ sel(nilai) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </article>
            </template>
          </div>

          <p v-if="memproses" role="status">
            Sedang memproses. Jawaban bisa memakan puluhan detik...
          </p>
          <p v-if="galatKirim" role="alert">
            {{ uraian(galatKirim) }}
            <RouterLink v-if="galatKirim.kode === 'tanpa_kanal'" to="/kanal">
              Sambungkan kanal
            </RouterLink>
          </p>
        </template>

        <form v-if="data.dipilih !== null || data.titipan" @submit.prevent="kirim">
          <label for="pertanyaan">Pertanyaan</label>
          <textarea
            id="pertanyaan"
            v-model="teks"
            name="isi"
            rows="3"
            :maxlength="MAKS"
            :readonly="memproses"
            aria-describedby="hitung-huruf"
            @keydown.ctrl.enter.prevent="kirim"
          ></textarea>
          <small id="hitung-huruf">{{ angka(teks.length) }} / {{ angka(MAKS) }} huruf</small>
          <p v-if="tertutup">Chat belum bisa dipakai: kuota habis atau layanan AI belum siap.</p>
          <p v-else-if="data.mengirim !== null && !memproses">
            Menunggu jawaban di percakapan lain sebelum bisa mengirim lagi.
          </p>
          <button type="submit" :disabled="!bolehKirim || data.sibuk">Kirim</button>
        </form>
      </section>
    </div>
  </main>
</template>

<style scoped>
main {
  max-width: 64rem;
}
.kolom {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  align-items: flex-start;
}
.daftar {
  flex: 1 1 14rem;
}
.obrolan {
  flex: 3 1 20rem;
  min-width: 0;
}
ul {
  list-style: none;
  padding: 0;
}
li,
article {
  border-bottom: 1px solid #e7e7e7;
  padding-bottom: 0.5rem;
  overflow-wrap: anywhere;
}
li small {
  display: block;
}
.judul[aria-current] {
  font-weight: bold;
}
.isi {
  white-space: pre-wrap;
}
.geser {
  overflow-x: auto;
}
table {
  border-collapse: collapse;
}
th,
td {
  border: 1px solid #e7e7e7;
  padding: 0.25rem 0.5rem;
  text-align: left;
}
textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
}
button {
  margin-right: 0.5rem;
}
</style>
