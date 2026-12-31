<script setup lang="ts">
import { computed, ref } from 'vue'
import { PLATFORM, type Platform } from '../api/klien'
import { angka } from '../format'
import { berubah, byte, MAKS_TRANSKRIP_BYTE, useDrafStore } from '../stores/draf'
import { useEpisodeStore } from '../stores/episode'
import { useKalenderStore } from '../stores/kalender'
import BidangBaca from './BidangBaca.vue'
import { angkaDiTeks, pakaiSalin } from './teksDraf'

const NAMA_PLATFORM: Record<Platform, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  threads: 'Threads',
  x: 'X',
  whatsapp: 'Status WhatsApp',
}
const MAKS_CATATAN = 4000

const props = defineProps<{ id: number }>()
const data = useDrafStore()
const episode = useEpisodeStore()
const kalender = useKalenderStore()
const entri = computed(() => data.daftar[props.id]!)
const server = computed(() => entri.value.keadaan.isi!.data)
const isi = computed(() => entri.value.paket)

const konfirmasi = ref(false)
/** Bidang yang sedang jadi isian; satu saja. */
const buka = ref('')
const petunjuk = computed(() => `petunjuk-paket-${props.id}`)

async function simpan() {
  await data.simpan(props.id, 'paket')
  if (!entri.value?.galat.paket) buka.value = ''
}
const judulDiganti = ref('')
const { pesan, salin } = pakaiSalin()

const memproses = computed(() => data.membuat?.id === props.id && data.membuat.jenis === 'paket')
/** Selama draf episode ini dibuat, semua isiannya dikunci. */
const dibuat = computed(() => data.membuat?.id === props.id)
const terkunci = computed(
  () => dibuat.value || (data.menyimpan?.id === props.id && data.menyimpan.jenis === 'paket'),
)
const ukuran = computed(() => byte(entri.value.form.transkrip))
const bolehBuat = computed(
  () =>
    !data.membuat &&
    data.menyimpan?.id !== props.id &&
    server.value.tersedia &&
    ukuran.value <= MAKS_TRANSKRIP_BYTE,
)

interface Bidang {
  kunci: string
  nama: string
  teks: string
  batas: number | null
  huruf: number
  cek: string
  judul: boolean
  berubah: boolean
  ubah: (nilai: string) => void
}

const bidang = computed<Bidang[]>(() => {
  const p = isi.value
  if (!p) return []
  const { batas } = server.value
  const dicek = server.value.paket?.angka_dicek ?? []
  const asal = server.value.paket?.isi
  const teksAsal: Record<string, string | undefined> = {
    deskripsi: asal?.deskripsi,
    catatan_episode: asal?.catatan_episode,
    ...asal?.caption,
    ...Object.fromEntries((asal?.judul ?? []).map((t, i) => [`judul-${i}`, t])),
  }
  const satu = (
    kunci: string,
    nama: string,
    teks: string,
    maks: number | null,
    ubah: Bidang['ubah'],
  ): Bidang => ({
    kunci,
    nama,
    teks,
    batas: maks,
    // X menghitung emoji dua, jadi pakai panjang UTF-16; yang lain per huruf.
    huruf: kunci === 'x' ? teks.length : [...teks].length,
    cek: angkaDiTeks(teks, dicek).join(', '),
    judul: kunci.startsWith('judul'),
    berubah: teks !== teksAsal[kunci],
    ubah,
  })
  return [
    ...p.judul.map((t, i) =>
      satu(`judul-${i}`, `Judul ${i + 1}`, t, batas.judul, (v) => (p.judul[i] = v)),
    ),
    satu('deskripsi', 'Deskripsi YouTube', p.deskripsi, batas.deskripsi, (v) => (p.deskripsi = v)),
    satu(
      'catatan_episode',
      'Catatan episode',
      p.catatan_episode,
      null,
      (v) => (p.catatan_episode = v),
    ),
    ...PLATFORM.map((k) =>
      satu(k, `Caption ${NAMA_PLATFORM[k]}`, p.caption[k], batas[k], (v) => (p.caption[k] = v)),
    ),
  ]
})

/** Angka yang penulisannya tidak ditemukan di teks tetap disebut. */
const angkaLain = computed(() => {
  const dicek = server.value.paket?.angka_dicek ?? []
  const ada = angkaDiTeks(bidang.value.map((b) => b.teks).join('\n'), dicek)
  return dicek.filter((a) => !ada.includes(a)).join(', ')
})

function minta() {
  if (!bolehBuat.value) return
  if (server.value.paket) konfirmasi.value = true
  else void data.buat(props.id, 'paket')
}

function timpa() {
  konfirmasi.value = false
  void data.buat(props.id, 'paket')
}

async function pakaiJudul(judul: string) {
  judulDiganti.value = ''
  const id = props.id
  if (await episode.jalankan(() => kalender.ubah(id, { judul }))) {
    judulDiganti.value = 'Judul episode diganti.'
  }
}
</script>

<template>
  <section aria-labelledby="judul-paket">
    <h3 id="judul-paket">Sesudah rekaman: Paket terbit</h3>

    <details :open="!server.paket">
      <summary>
        Bahan paket (catatan, transkrip) dan buat ulang{{
          entri.form.transkrip ? ' - ada transkrip terisi' : ''
        }}
      </summary>
      <form data-form="paket" @submit.prevent="minta">
        <label
          >Catatan isi episode (minimal 30 huruf bila tanpa transkrip)
          <textarea
            v-model="entri.form.catatan"
            name="catatan"
            rows="4"
            :maxlength="MAKS_CATATAN"
            :readonly="dibuat"
          ></textarea>
        </label>
        <p>
          <small>{{ angka(entri.form.catatan.length) }} / {{ angka(MAKS_CATATAN) }} huruf</small>
        </p>
        <label
          >Transkrip (boleh kosong)
          <textarea
            v-model="entri.form.transkrip"
            name="transkrip"
            rows="6"
            aria-describedby="ket-transkrip"
            :readonly="dibuat"
          ></textarea>
        </label>
        <p id="ket-transkrip">
          <small
            >{{ angka(ukuran) }} / {{ angka(MAKS_TRANSKRIP_BYTE) }} byte. Transkrip dan catatan
            dikirim ke Claude. Transkrip tidak disimpan. Hapus dulu hal pribadi tamu.</small
          >
        </p>
        <p v-if="ukuran > MAKS_TRANSKRIP_BYTE" role="alert">
          Transkrip terlalu panjang. Potong dulu sebelum membuat paket.
        </p>

        <div v-if="konfirmasi">
          <p>Paket yang ada akan ditimpa, termasuk ubahan yang belum disimpan. Kuota terpotong.</p>
          <button type="button" data-aksi="timpa" :disabled="!bolehBuat" @click="timpa">
            Ya, buat ulang
          </button>
          <button type="button" @click="konfirmasi = false">Batal</button>
        </div>
        <button v-else type="submit" :disabled="!bolehBuat">
          {{ server.paket ? 'Buat ulang paket' : 'Buat paket terbit' }}
        </button>
      </form>
    </details>

    <p v-if="memproses" role="status">
      Sedang menyusun paket terbit. Bisa lebih dari satu menit...
    </p>
    <p v-else-if="data.membuat">Menunggu draf lain selesai dibuat.</p>
    <p v-if="entri.galat.paket" role="alert">{{ entri.galat.paket }}</p>

    <p v-if="!isi">Belum ada paket terbit.</p>
    <form v-else data-form="isi-paket" @submit.prevent="simpan">
      <p>Tidak ada yang diunggah otomatis. Baca dulu sebelum dipakai.</p>
      <p :id="petunjuk" class="kecil">
        Klik teks untuk mengubah (keyboard: Tab ke teks lalu Enter, Esc untuk selesai).
      </p>
      <div v-if="entri.bentrok.paket" data-uji="bentrok">
        <p role="alert">
          Paket terbit di server sudah berubah, sedangkan ubahan Anda belum disimpan. Pilih salah
          satu sebelum menyimpan.
        </p>
        <button
          type="button"
          data-aksi="pakai-lokal"
          :disabled="terkunci"
          @click="data.pakaiLokal(id, 'paket')"
        >
          Pertahankan ubahan saya
        </button>
        <button
          type="button"
          data-aksi="pakai-server"
          :disabled="terkunci"
          @click="data.pakaiServer(id, 'paket')"
        >
          Pakai versi server (ubahan saya dibuang)
        </button>
      </div>
      <p v-if="angkaLain" class="cek">cek angka ini: {{ angkaLain }}</p>

      <div v-for="b in bidang" :key="b.kunci" :data-bidang="b.kunci">
        <BidangBaca
          :nama="b.nama"
          :petunjuk="petunjuk"
          :terbuka="buka === b.kunci"
          :berubah="b.berubah"
          @buka="buka = b.kunci"
          @tutup="buka = ''"
        >
          <template #baca>{{ b.teks || '(kosong)' }}</template>
          <label
            >{{ b.nama }}
            <textarea
              :value="b.teks"
              :rows="b.judul ? 2 : b.kunci === 'deskripsi' ? 8 : 4"
              :readonly="terkunci"
              @input="b.ubah(($event.target as HTMLTextAreaElement).value)"
            ></textarea>
          </label>
        </BidangBaca>
        <small data-uji="hitung">
          {{ angka(b.huruf) }}<template v-if="b.batas !== null"> / {{ angka(b.batas) }}</template>
          huruf
        </small>
        <p v-if="b.batas !== null && b.huruf > b.batas" class="lebih">
          kelebihan {{ angka(b.huruf - b.batas) }} huruf
        </p>
        <p v-if="b.cek" class="cek">cek angka ini: {{ b.cek }}</p>
        <p>
          <button
            type="button"
            data-aksi="salin"
            :aria-label="`Salin ${b.nama}`"
            @click="salin(b.teks, b.nama)"
          >
            Salin
          </button>
          <button
            v-if="b.judul"
            type="button"
            data-aksi="pakai-judul"
            :aria-label="`Pakai judul ini: ${b.nama}`"
            :disabled="episode.sibuk || !b.teks.trim()"
            @click="pakaiJudul(b.teks.trim())"
          >
            Pakai judul ini
          </button>
        </p>
      </div>

      <p v-if="pesan" role="status">{{ pesan }}</p>
      <p v-if="judulDiganti" role="status">{{ judulDiganti }}</p>
      <p v-if="berubah(entri, 'paket')" role="status">Ada ubahan yang belum disimpan.</p>
      <button type="submit" :disabled="terkunci || entri.bentrok.paket || !berubah(entri, 'paket')">
        Simpan ubahan
      </button>
    </form>
  </section>
</template>

<style scoped src="./draf.css"></style>
