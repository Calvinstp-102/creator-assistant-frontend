<script setup lang="ts">
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import { computed, nextTick, onMounted, ref } from 'vue'
import DialogHapus from '../../../global/components/DialogHapus.vue'
import IkonGaris from '../../../global/components/IkonGaris.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import NavHalaman from '../../../global/components/NavHalaman.vue'
import { angka, NAMA_STATUS, tanggalData } from '../../../global/format'
import { useAkunStore } from '../../akun/stores/akun'
import { useChatStore, type GalatChat } from '../stores/chat'

const MAKS = 1000
const GALAT: Record<string, { judul: string; isi?: string }> = {
  kuota_habis: {
    judul: 'Kuota pesan sudah habis',
    isi: 'Kuota harian terisi lagi besok, kuota bulanan bulan depan.',
  },
  batas_biaya: {
    judul: 'Batas biaya AI tercapai',
    isi: 'Fitur AI berhenti sementara. Jadwal dan catatan tetap bisa dipakai.',
  },
  ai_tidak_tersedia: { judul: 'Layanan AI sedang mati', isi: 'Coba beberapa saat lagi.' },
  tanpa_kanal: {
    judul: 'Tanya butuh kanal',
    isi: 'Sambungkan kanal dulu supaya pertanyaan soal angka bisa dijawab.',
  },
  batas_waktu: {
    judul: 'Jawaban terlalu lama',
    isi: 'Pertanyaan mungkin tetap tersimpan; periksa pesan di atas sebelum mengirim lagi.',
  },
}
/** Menurut kontrak, pada galat ini pertanyaan tidak disimpan. */
const TIDAK_TERSIMPAN = ['kuota_habis', 'batas_biaya', 'ai_tidak_tersedia']

const data = useChatStore()
const akun = useAkunStore()
const akanDihapus = ref<{ id: string; judul: string }>()
/** Di HP hanya percakapan yang dibuka yang tampil, kecuali diminta semua. */
const semua = ref(false)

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
const galat = computed(() => data.galatAksi ?? galatKirim.value)

/** Alasan kirim terkunci, sejauh bisa dibaca dari kuota. */
const terkunci = computed(() => {
  const k = kuota.value
  if (!k || k.tersedia) return
  if (k.bulanan.terpakai >= k.bulanan.batas) {
    return {
      judul: 'Pesan bulan ini sudah habis',
      isi: `${angka(k.bulanan.terpakai)} dari ${angka(k.bulanan.batas)} terpakai. Bisa bertanya lagi bulan depan.`,
    }
  }
  if (k.harian.terpakai >= k.harian.batas) {
    return {
      judul: 'Pesan hari ini sudah habis',
      isi: `${angka(k.harian.terpakai)} dari ${angka(k.harian.batas)} terpakai. Bisa bertanya lagi besok.`,
    }
  }
  return {
    judul: 'Tanya belum bisa dipakai',
    isi: 'Layanan AI belum siap atau batas biaya AI sudah tercapai.',
  }
})

const sisa = (h: { terpakai: number; batas: number }) => angka(Math.max(0, h.batas - h.terpakai))
const judul = (nilai: string | null) => nilai ?? 'Percakapan baru'
const judulKini = computed(() => {
  const item = data.daftar.isi?.data.items.find((p) => p.id === data.dipilih)
  return data.dipilih === null ? 'Tanya' : judul(item?.judul ?? null)
})
const zona = computed(() => akun.pengguna?.zona_waktu ?? 'Asia/Jakarta')
const format = (waktu: Date, opsi: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('id-ID', { ...opsi, timeZone: zona.value }).format(waktu)
const jam = (iso: string) => format(new Date(iso), { hour: '2-digit', minute: '2-digit' })

/** "Hari ini, 13.20", "Selasa, 29 Des", atau "20 Des" (dengan tahun bila bukan tahun ini). */
function kapan(iso: string): string {
  const waktu = new Date(iso)
  const kini = new Date()
  const hari: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
  const penuh = { ...hari, year: 'numeric' } as const
  if (format(waktu, penuh) === format(kini, penuh)) return `Hari ini, ${jam(iso)}`
  if (kini.getTime() - waktu.getTime() < 6 * 864e5) {
    return format(waktu, { ...hari, weekday: 'long' })
  }
  const tahun = { year: 'numeric' } as const
  return format(waktu, format(waktu, tahun) === format(kini, tahun) ? hari : penuh)
}

/** Tabel dari semua jawaban, dinomori agar bisa dirujuk dari pesannya. */
const bukti = computed(() =>
  (data.dipilih === null ? [] : (data.pesan.isi?.data.items ?? []))
    .flatMap((p) => (p.data_mentah ?? []).map((tabel) => ({ pesan: p.id, tabel })))
    .map((b, i) => ({ ...b, nomor: i + 1 })),
)

// Selain "Jadwal konten" (buatan pengguna), tabel bukti berasal dari YouTube.
const buktiYoutube = computed(() => bukti.value.some((b) => b.tabel.judul !== 'Jadwal konten'))
// Pesan baku (ditolak) bukan tulisan AI. data_mentah hanya terisi pada jawaban yang ditolak,
// jadi penanda YouTube di kolom obrolan tidak bisa bergantung pada tabel.
const adaJawaban = computed(
  () =>
    data.dipilih !== null &&
    !!data.pesan.isi?.data.items.some((p) => p.peran === 'asisten' && !p.ditolak),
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

const judulGalat = (g: GalatChat) =>
  GALAT[g.kode]?.judul ?? (data.galatAksi ? 'Tidak berhasil' : 'Jawaban gagal dibuat')
function uraian(g: GalatChat): string {
  const isi = GALAT[g.kode]?.isi ?? g.pesan
  return TIDAK_TERSIMPAN.includes(g.kode) ? `${isi} Pertanyaan belum terkirim.` : isi
}

function kirim() {
  if (!bolehKirim.value) return
  void (data.dipilih === null ? data.kirimTitipan() : data.kirim())
}

function buka(id: string) {
  semua.value = false
  void data.pilih(id)
}

async function hapus() {
  const target = akanDihapus.value
  if (target && (await data.hapus(target.id))) akanDihapus.value = undefined
}

function mintaHapus(id: string, nama: string) {
  data.galatAksi = null
  akanDihapus.value = { id, judul: nama }
}

onMounted(data.segarkan)
</script>

<template>
  <main class="tanya">
    <aside class="daftar" aria-labelledby="judul-daftar" :aria-busy="data.daftar.memuat">
      <div class="antara">
        <h2 id="judul-daftar">Percakapan</h2>
        <button
          type="button"
          class="btn thin"
          data-aksi="buat"
          aria-label="Percakapan baru"
          :disabled="data.sibuk"
          @click="data.buat"
        >
          <IkonGaris nama="tambah" :ukuran="18" />Baru
        </button>
      </div>
      <KeadaanMemuat v-if="data.daftar.memuat">Memuat percakapan...</KeadaanMemuat>
      <KotakGagal
        v-if="data.daftar.galat"
        judul="Percakapan gagal dimuat"
        :pesan="data.daftar.galat"
        @ulang="data.muatDaftar"
      />

      <template v-if="data.daftar.isi">
        <p v-if="data.daftar.isi.meta.kecukupan === 'kosong'">
          Belum ada percakapan. Mulai dengan satu pertanyaan.
        </p>
        <template v-else>
          <ul :class="{ ringkas: data.dipilih !== null && !semua }">
            <li
              v-for="item in data.daftar.isi.data.items"
              :key="item.id"
              :class="{ aktif: data.dipilih === item.id }"
            >
              <button
                type="button"
                class="judul"
                data-aksi="buka"
                :aria-current="data.dipilih === item.id ? 'true' : undefined"
                @click="buka(item.id)"
              >
                <b>{{ judul(item.judul) }}</b>
                <small>{{ kapan(item.diperbarui_pada) }}</small>
              </button>
              <button
                type="button"
                class="silang"
                data-aksi="hapus"
                :aria-label="`Hapus percakapan ${judul(item.judul)}`"
                :disabled="data.sibuk || data.mengirim === item.id"
                @click="mintaHapus(item.id, judul(item.judul))"
              >
                <IkonGaris nama="tutup" :ukuran="20" />
              </button>
            </li>
          </ul>
          <button
            v-if="data.dipilih !== null"
            type="button"
            class="btn thin semua"
            :aria-expanded="semua"
            @click="semua = !semua"
          >
            {{ semua ? 'Sembunyikan yang lain' : 'Semua percakapan' }}
          </button>
          <NavHalaman
            :class="{ ringkas: data.dipilih !== null && !semua }"
            :halaman="data.daftar.isi.data.halaman"
            :total-halaman="data.daftar.isi.data.total_halaman"
            :total="data.daftar.isi.data.total"
            :sibuk="data.daftar.memuat"
            @ke="data.keHalaman"
          />
        </template>
      </template>
    </aside>

    <section class="obrolan" aria-labelledby="judul-pesan" :aria-busy="data.pesan.memuat">
      <h1 id="judul-pesan">{{ judulKini }}</h1>
      <p v-if="data.dipilih === null && !data.titipan" class="redup">
        Pilih percakapan, atau mulai dengan satu pertanyaan.
      </p>
      <p v-else-if="data.dipilih === null" class="redup">
        Pertanyaan belum dikirim. Tekan Kirim untuk memulai percakapan baru, atau pilih percakapan.
      </p>
      <template v-if="data.dipilih !== null">
        <KeadaanMemuat v-if="data.pesan.memuat">Memuat pesan...</KeadaanMemuat>
        <KotakGagal
          v-if="data.pesan.galat"
          judul="Pesan gagal dimuat"
          :pesan="data.pesan.galat"
          aksi="ulang-pesan"
          @ulang="data.muatPesan"
        />

        <div role="log" aria-label="Isi percakapan">
          <template v-if="data.pesan.isi">
            <p v-if="!data.pesan.isi.data.items.length" class="redup">
              Belum ada pesan. Tanyakan tentang kanal atau video Anda.
            </p>
            <article v-for="p in data.pesan.isi.data.items" :key="p.id" :class="p.peran">
              <h2 class="sr">{{ p.peran === 'pengguna' ? 'Anda' : 'Asisten' }}</h2>
              <p class="isi">{{ p.isi }}</p>
              <time :datetime="p.dibuat_pada">{{ kapan(p.dibuat_pada) }}</time>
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
            </article>
          </template>
        </div>

        <p v-if="memproses" role="status" class="proses">
          <span class="pita-suara" aria-hidden="true"><i v-for="n in 12" :key="n" /></span>
          Sedang memproses. Bisa puluhan detik.
        </p>
      </template>

      <KotakKeadaan
        v-if="galat && !akanDihapus"
        :nada="galat.kode === 'tanpa_kanal' ? 'netral' : 'gagal'"
        :judul="judulGalat(galat)"
      >
        <p role="alert">{{ uraian(galat) }}</p>
        <template v-if="galat.kode === 'tanpa_kanal'" #aksi>
          <RouterLink to="/kanal" class="btn go">Sambungkan kanal YouTube</RouterLink>
        </template>
        <template v-else-if="galat.kode === 'ai_tidak_tersedia' && galatKirim" #aksi>
          <button type="button" class="btn" data-aksi="ulang-kirim" @click="kirim">
            Coba lagi
          </button>
        </template>
      </KotakKeadaan>
      <KotakKeadaan v-else-if="terkunci" nada="gagal" :judul="terkunci.judul">
        <p role="note">{{ terkunci.isi }}</p>
      </KotakKeadaan>

      <template v-if="adaJawaban">
        <p class="kecil">
          Kalimat jawaban disusun AI; angka kanal dan judul video berasal dari YouTube.
        </p>
        <AsalYoutube />
      </template>

      <form @submit.prevent="kirim">
        <div class="bidang">
          <label for="pertanyaan">Pertanyaan</label>
          <textarea
            id="pertanyaan"
            v-model="teks"
            name="isi"
            rows="2"
            :maxlength="MAKS"
            :readonly="memproses"
            aria-describedby="hitung-huruf"
            placeholder="Tanya soal kanalmu"
            @keydown.ctrl.enter.prevent="kirim"
          ></textarea>
          <small id="hitung-huruf">
            {{ angka(teks.length) }} dari {{ angka(MAKS) }} huruf · Ctrl+Enter untuk kirim
          </small>
        </div>
        <p v-if="data.mengirim !== null && !memproses" role="note">
          Menunggu jawaban di percakapan lain sebelum bisa mengirim lagi.
        </p>
        <div class="antara">
          <p v-if="data.kuota.galat" role="alert">
            {{ data.kuota.galat }}
            <button type="button" data-aksi="ulang-kuota" @click="data.muatKuota">Coba lagi</button>
          </p>
          <p v-else-if="kuota" data-uji="kuota" class="mono kuota">
            Sisa {{ sisa(kuota.harian) }} dari {{ angka(kuota.harian.batas) }} hari ini ·
            {{ sisa(kuota.bulanan) }} dari {{ angka(kuota.bulanan.batas) }} bulan ini
          </p>
          <p v-else role="status">Memuat kuota...</p>
          <button type="submit" class="btn go" :disabled="!bolehKirim || data.sibuk">
            Kirim<IkonGaris nama="kirim" :ukuran="18" />
          </button>
        </div>
      </form>
    </section>

    <aside v-if="bukti.length" class="bukti" aria-labelledby="judul-bukti">
      <h2 id="judul-bukti">Bukti</h2>
      <p class="redup">Asal angka di jawaban.</p>
      <AsalYoutube v-if="buktiYoutube" />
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
          <tbody class="mono">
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
    </aside>

    <DialogHapus
      v-if="akanDihapus"
      :judul="akanDihapus.judul"
      kepala="Hapus percakapan?"
      tombol="Hapus percakapan"
      :galat="data.galatAksi?.pesan"
      :mengirim="data.sibuk"
      @batal="akanDihapus = undefined"
      @hapus="hapus"
    >
      "{{ akanDihapus.judul }}" beserta pesannya akan dihapus. Kuota tidak kembali.
    </DialogHapus>
  </main>
</template>

<style scoped>
.tanya {
  display: flex;
  align-items: stretch;
  padding: 0;
  min-height: calc(100vh - 78px);
}
.daftar,
.obrolan,
.bukti {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.daftar {
  width: 300px;
  flex: none;
  padding: 40px 24px;
}
.obrolan {
  flex: 1;
  gap: 20px;
  padding: 40px 56px;
  border-left: 1px solid var(--hair);
}
.bukti {
  width: 420px;
  flex: none;
  gap: 14px;
  padding: 40px 24px;
  background: var(--paper);
}
.antara {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
}
h1,
h2,
h1 + p,
p {
  margin: 0;
}
h1 {
  font-size: 1.9rem;
  overflow-wrap: anywhere;
}
.daftar h2,
.bukti h2 {
  font-size: 19px;
}
.redup {
  color: var(--mut);
}
.daftar > .antara {
  margin-bottom: 12px;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
li {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--hair);
}
li.aktif {
  background: var(--paper);
  box-shadow: inset 6px 0 0 var(--lime);
}
.judul {
  flex: 1;
  display: block;
  min-width: 0;
  min-height: 60px;
  padding: 10px 14px;
  border: 0;
  border-radius: var(--sudut-kecil);
  text-align: left;
  font-weight: 400;
  overflow-wrap: anywhere;
}
.judul b,
.judul small {
  display: block;
}
.silang {
  width: 44px;
  padding: 0;
  border: 0;
}
.semua {
  display: none;
}
[role='log'] {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
article {
  max-width: 560px;
  overflow-wrap: anywhere;
}
article.pengguna {
  align-self: flex-end;
  max-width: 85%;
  text-align: right;
}
.isi {
  white-space: pre-wrap;
}
.asisten .isi {
  font-size: 18px;
}
.pengguna .isi {
  padding: 12px 18px;
  background: var(--ink);
  color: var(--bg);
  text-align: left;
  clip-path: polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%);
}
time {
  display: block;
  margin-top: 4px;
  font-size: 13px;
  color: var(--mut);
}
.rujuk {
  padding: 0;
  margin-right: 1rem;
  border: 0;
  text-decoration: underline;
}
.proses {
  display: flex;
  align-items: center;
  gap: 14px;
}
.pita-suara {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 28px;
}
.pita-suara i {
  width: 3px;
  height: 40%;
  background: currentColor;
  animation: denyut 0.9s ease-in-out infinite alternate;
}
.pita-suara i:nth-child(3n) {
  animation-delay: -0.3s;
}
.pita-suara i:nth-child(3n + 1) {
  animation-delay: -0.6s;
}
@keyframes denyut {
  to {
    height: 100%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pita-suara i {
    animation: none;
  }
}
.keadaan {
  margin: 0;
}
form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: auto;
}
.bidang {
  margin: 0;
}
.bidang small {
  font-weight: 400;
}
.kuota {
  font-size: 13px;
  color: var(--mut);
}
form [type='submit'] {
  margin-left: auto;
}
table {
  border: 0;
  background: transparent;
  font-size: 13px;
}
th,
td {
  padding: 12px 6px;
  border: 0;
  border-bottom: 1px solid var(--hair);
  text-align: right;
  overflow-wrap: anywhere;
}
/* Judul kolom tidak dipatah di tengah kata; tabel bisa digeser. */
thead th {
  border-bottom: 2px solid var(--ink);
  overflow-wrap: normal;
}
tr > :first-child {
  padding-left: 0;
  text-align: left;
}
td.utuh {
  white-space: nowrap;
}
/* Kolom Judul juga tidak dipatah di tengah kata. */
td:not(.utuh) {
  overflow-wrap: normal;
}
caption {
  font-weight: 600;
}
.geser {
  overflow-x: auto;
}

/* Di bawah 1200px bukti pindah ke bawah pesan agar tidak terpotong. */
@media (max-width: 1199px) {
  .tanya {
    display: grid;
    grid-template-columns: 260px minmax(0, 1fr);
    align-content: start;
  }
  .daftar {
    width: auto;
    grid-row: span 2;
  }
  .obrolan {
    padding: 32px 24px;
  }
  .bukti {
    width: auto;
    grid-column: 2;
  }
}
@media (max-width: 700px) {
  .tanya {
    display: flex;
    flex-direction: column;
    padding: 0;
  }
  .daftar,
  .obrolan,
  .bukti {
    padding: 24px 18px;
  }
  .obrolan {
    flex: none;
    border-left: 0;
    border-top: 1px solid var(--hair);
  }
  ul.ringkas li:not(.aktif),
  .halaman.ringkas {
    display: none;
  }
  .semua {
    display: inline-flex;
    margin-top: 8px;
  }
}
</style>
