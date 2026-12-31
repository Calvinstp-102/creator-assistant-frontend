<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import NavHalaman from '../components/NavHalaman.vue'
import { angka, NAMA_STATUS, tanggalData } from '../format'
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
const zona = computed(() => akun.pengguna?.zona_waktu ?? 'Asia/Jakarta')
const jam = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { timeStyle: 'short', timeZone: zona.value })
const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: zona.value,
  })

/** Tabel dari semua jawaban, dinomori agar bisa dirujuk dari pesannya. */
const bukti = computed(() =>
  (data.dipilih === null ? [] : (data.pesan.isi?.data.items ?? []))
    .flatMap((p) => (p.data_mentah ?? []).map((tabel) => ({ pesan: p.id, tabel })))
    .map((b, i) => ({ ...b, nomor: i + 1 })),
)

async function lihat(nomor: number) {
  await nextTick()
  const wadah = document.getElementById(`tabel-${nomor}`)
  wadah?.focus({ preventScroll: true })
  wadah?.scrollIntoView?.({ block: 'center' })
}
// Tabel bukti membawa nama kolom basis data; di layar dipakai istilah yang sama dengan dasbor.
const NAMA_KOLOM: Record<string, string> = {
  views: 'Penayangan',
  menit_ditonton: 'Waktu tonton (menit)',
  sub_masuk: 'Subscriber didapat',
  sub_keluar: 'Subscriber hilang',
  total_subscriber: 'Total subscriber',
}
const namaKolom = (kunci: string) => NAMA_KOLOM[kunci] ?? kunci
const TANGGAL = /\d{4}-\d{2}-\d{2}/g
const tanggalDiTeks = (teks: string) => teks.replace(TANGGAL, (t) => tanggalData(t, 'short'))

function sel(nilai: string | number | null, kolom: string | undefined): string {
  if (typeof nilai !== 'string') return angka(nilai)
  if (kolom === 'Metrik') return namaKolom(nilai)
  if (kolom === 'Status') return (NAMA_STATUS as Record<string, string>)[nilai] ?? nilai
  return kolom === 'Terbit' || kolom === 'Jadwal' ? tanggalDiTeks(nilai) : nilai
}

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
    <div class="kepala">
      <div>
        <h1>Chat</h1>
        <p>
          {{
            bukti.length
              ? 'Jawaban di catatan, angka asalnya di papan sebelahnya.'
              : 'Tanyakan soal kanal Anda, jawabannya muncul sebagai catatan.'
          }}
        </p>
      </div>
      <p v-if="data.kuota.galat" role="alert">
        {{ data.kuota.galat }}
        <button type="button" data-aksi="ulang-kuota" @click="data.muatKuota">Coba lagi</button>
      </p>
      <p v-else-if="kuota" data-uji="kuota" class="kecil">
        Sisa kuota: {{ sisa(kuota.harian) }} dari {{ angka(kuota.harian.batas) }} pesan hari ini,
        {{ sisa(kuota.bulanan) }} dari {{ angka(kuota.bulanan.batas) }} bulan ini.
      </p>
      <p v-else role="status">Memuat kuota...</p>
    </div>

    <p v-if="data.galatAksi" role="alert">
      {{ uraian(data.galatAksi) }}
      <RouterLink v-if="data.galatAksi.kode === 'tanpa_kanal'" to="/kanal">
        Sambungkan kanal
      </RouterLink>
    </p>

    <div class="kolom" :class="{ berbukti: bukti.length }">
      <section class="daftar" aria-labelledby="judul-daftar" :aria-busy="data.daftar.memuat">
        <h2 id="judul-daftar">Percakapan</h2>
        <button
          type="button"
          class="utama"
          data-aksi="buat"
          :disabled="data.sibuk"
          @click="data.buat"
        >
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
            <ul class="daftar-kartu">
              <li
                v-for="item in data.daftar.isi.data.items"
                :key="item.id"
                class="kartu"
                :class="{ aktif: data.dipilih === item.id }"
              >
                <button
                  type="button"
                  class="judul"
                  data-aksi="buka"
                  :aria-current="data.dipilih === item.id ? 'true' : undefined"
                  @click="data.pilih(item.id)"
                >
                  {{ judul(item.judul) }}
                </button>
                <small>{{ tanggal(item.diperbarui_pada) }} {{ jam(item.diperbarui_pada) }}</small>
                <div v-if="konfirmasi === item.id" class="konfirmasi">
                  <p>Hapus "{{ judul(item.judul) }}" beserta pesannya? Kuota tidak kembali.</p>
                  <button
                    type="button"
                    class="bahaya"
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
                <time :datetime="p.dibuat_pada">
                  {{ jam(p.dibuat_pada) }}
                  <small>{{ tanggal(p.dibuat_pada) }}</small>
                </time>
                <div>
                  <h3>{{ p.peran === 'pengguna' ? 'Anda' : 'Asisten' }}</h3>
                  <p class="isi">{{ p.isi }}</p>
                  <button
                    v-for="r in bukti.filter((r) => r.pesan === p.id)"
                    :key="r.nomor"
                    type="button"
                    class="rujuk"
                    data-aksi="lihat-tabel"
                    @click="lihat(r.nomor)"
                  >
                    Lihat tabel {{ r.nomor }}
                  </button>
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

        <form v-if="data.dipilih !== null || data.titipan" class="lembar" @submit.prevent="kirim">
          <label for="pertanyaan">Pertanyaan</label>
          <textarea
            id="pertanyaan"
            v-model="teks"
            name="isi"
            rows="3"
            :maxlength="MAKS"
            :readonly="memproses"
            aria-describedby="hitung-huruf"
            placeholder="Misalnya: video mana yang paling banyak ditonton belakangan ini?"
            @keydown.ctrl.enter.prevent="kirim"
          ></textarea>
          <small id="hitung-huruf">
            {{ angka(teks.length) }} / {{ angka(MAKS) }} huruf. Ctrl+Enter untuk mengirim.
          </small>
          <p v-if="tertutup" role="note">
            Chat belum bisa dipakai: kuota habis atau layanan AI belum siap.
          </p>
          <p v-else-if="data.mengirim !== null && !memproses" role="note">
            Menunggu jawaban di percakapan lain sebelum bisa mengirim lagi.
          </p>
          <button type="submit" :disabled="!bolehKirim || data.sibuk">Kirim</button>
        </form>
      </section>

      <div v-if="bukti.length" class="bukti">
        <div
          v-for="r in bukti"
          :id="`tabel-${r.nomor}`"
          :key="r.nomor"
          class="geser"
          tabindex="0"
          role="region"
          :aria-label="`Tabel ${r.nomor}. ${tanggalDiTeks(r.tabel.judul)}`"
        >
          <table>
            <caption>
              {{
                `Tabel ${r.nomor}. ${tanggalDiTeks(r.tabel.judul)}`
              }}
            </caption>
            <thead>
              <tr>
                <th v-for="(k, j) in r.tabel.kolom" :key="j" scope="col">{{ namaKolom(k) }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(baris, j) in r.tabel.baris" :key="j">
                <td
                  v-for="(nilai, n) in baris"
                  :key="n"
                  :class="{ utuh: r.tabel.kolom[n] !== 'Judul' }"
                >
                  {{ sel(nilai, r.tabel.kolom[n]) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.kolom {
  display: grid;
  grid-template-columns: 15rem minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}
.kolom.berbukti {
  grid-template-columns: 13rem minmax(0, 1fr) minmax(0, 34rem);
}
.bukti table {
  font-size: 0.9rem;
}
.bukti th,
.bukti td {
  padding-inline: 0.45rem;
}
td.utuh {
  white-space: nowrap;
}
/* Di bawah 1200px tabel pindah ke bawah pesan agar tidak terpotong. */
@media (max-width: 1199px) and (min-width: 1001px) {
  .kolom.berbukti {
    grid-template-columns: 13rem minmax(0, 1fr);
  }
  .bukti {
    grid-column: 2;
  }
}
h2 {
  font-size: 1.05rem;
  margin: 0 0 0.5rem;
}
.daftar > button {
  width: 100%;
  margin-bottom: 0.6rem;
}
li.kartu {
  padding: 0.35rem 0.5rem;
}
li.aktif {
  border-color: var(--fokus);
  box-shadow: 0 0 0 2px var(--fokus);
}
li .judul {
  display: block;
  width: 100%;
  text-align: left;
  border: 0;
  padding: 0.25rem 0;
  font: 600 1rem/1.2 var(--sempit);
}
li small {
  display: block;
}
li [data-aksi='hapus'] {
  font-size: 0.85rem;
  padding: 0.2rem 0.6rem;
  margin-top: 0.25rem;
}
.konfirmasi button {
  margin-right: 0.5rem;
}
.obrolan {
  min-width: 0;
}
[role='log'] {
  background: var(--kertas);
  border: 1px solid var(--bingkai);
  border-radius: var(--sudut);
}
[role='log']:empty {
  display: none;
}
[role='log'] > p {
  padding: 0 1rem;
}
article {
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  border-bottom: 1px solid var(--garis);
  overflow-wrap: anywhere;
}
article:last-child {
  border-bottom: 0;
}
time {
  font: 0.9rem var(--sempit);
  padding: 0.8rem 0.5rem;
  color: var(--redup);
}
time small {
  display: block;
}
article > div {
  padding: 0.6rem 1rem 0.8rem;
  border-left: 1px solid var(--garis);
}
article h3 {
  font-size: 0.9rem;
  color: var(--redup);
  margin: 0;
}
article.pengguna .isi {
  font-weight: 600;
}
.isi {
  white-space: pre-wrap;
  margin: 0.2rem 0;
}
.rujuk {
  border: 0;
  background: none;
  padding: 0;
  margin-right: 1rem;
  color: var(--fokus);
  text-decoration: underline;
}
form {
  margin-top: 0.75rem;
}
form label {
  display: block;
}
textarea {
  display: block;
  width: 100%;
}
form button {
  display: block;
  margin: 0.5rem 0 0 auto;
}
.bukti {
  min-width: 0;
}
.geser {
  overflow-x: auto;
  margin-bottom: 1rem;
}
caption {
  background: var(--kopi);
  color: var(--kertas);
  padding: 0.45rem 0.7rem;
  font: 600 0.95rem var(--sempit);
}

@media (max-width: 1000px) {
  .kolom,
  .kolom.berbukti {
    grid-template-columns: minmax(0, 1fr);
  }
  /* Percakapan berjajar ke samping agar pesan tidak terdorong jauh ke bawah. */
  .daftar ul {
    display: flex;
    overflow-x: auto;
    gap: 0.5rem;
    padding: 2px 2px 0.5rem;
  }
  .daftar li {
    flex: 0 0 13rem;
    margin: 0;
  }
  article {
    grid-template-columns: 4.2rem minmax(0, 1fr);
  }
}
</style>
