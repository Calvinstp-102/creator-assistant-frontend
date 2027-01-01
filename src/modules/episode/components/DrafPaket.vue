<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { PLATFORM, type Platform } from '../api'
import { angka } from '../../../global/format'
import { berubah, byte, MAKS_TRANSKRIP_BYTE, useDrafStore } from '../stores/draf'
import { useEpisodeStore } from '../stores/episode'
import { useKalenderStore } from '../../rencana/stores/kalender'
import DialogBingkai from '../../../global/components/DialogBingkai.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import { angkaDiTeks, pakaiSalin } from './teksDraf'

const NAMA_PLATFORM: Record<Platform, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  threads: 'Threads',
  x: 'X',
  whatsapp: 'Status WhatsApp',
}
const MAKS_CATATAN = 4000

/** aktif: tabnya sedang tampil. */
const props = defineProps<{ id: string; aktif: boolean }>()
const data = useDrafStore()
const episode = useEpisodeStore()
const kalender = useKalenderStore()
const entri = computed(() => data.daftar[props.id]!)
const server = computed(() => entri.value.keadaan.isi!.data)
const isi = computed(() => entri.value.paket)

const konfirmasi = ref(false)
// Dialog di tab tersembunyi akan mengunci halaman, jadi ditutup saat tab ditinggalkan.
watch(
  () => props.aktif,
  () => (konfirmasi.value = false),
)
async function simpan() {
  await data.simpan(props.id, 'paket')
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

/** Semua judul tampil bersama sebagai satu saluran. */
const SALURAN_JUDUL = 'judul'
const saluran = ref(SALURAN_JUDUL)
const kelompok = (b: Bidang) => (b.judul ? SALURAN_JUDUL : b.kunci)
const lebih = (b: Bidang) => b.batas !== null && b.huruf > b.batas
const daftarSaluran = computed(() => {
  const [judul, lain] = [bidang.value.filter((b) => b.judul), bidang.value.filter((b) => !b.judul)]
  return [
    {
      kunci: SALURAN_JUDUL,
      nama: 'Judul YouTube',
      hitung: `${angka(judul.length)} pilihan`,
      lebih: judul.some(lebih),
      berubah: judul.some((b) => b.berubah),
    },
    ...lain.map((b) => ({
      kunci: b.kunci,
      nama: b.nama,
      hitung:
        b.batas === null ? `${angka(b.huruf)} huruf` : `${angka(b.huruf)} / ${angka(b.batas)}`,
      lebih: lebih(b),
      berubah: b.berubah,
    })),
  ]
})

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
    <h2 id="judul-paket" class="sr">Paket terbit</h2>
    <p role="note"><b>Tidak ada yang diunggah otomatis.</b> Salin sendiri ke tiap platform.</p>

    <form data-form="paket" @submit.prevent="minta">
      <div class="bahan">
        <label>
          Catatan isi episode (minimal 30 huruf bila tanpa transkrip)
          <textarea
            v-model="entri.form.catatan"
            name="catatan"
            rows="4"
            :maxlength="MAKS_CATATAN"
            :readonly="dibuat"
          ></textarea>
          <small>{{ angka(entri.form.catatan.length) }} / {{ angka(MAKS_CATATAN) }} huruf</small>
        </label>
        <label>
          Transkrip (boleh kosong)
          <textarea
            v-model="entri.form.transkrip"
            name="transkrip"
            rows="4"
            aria-describedby="ket-transkrip"
            :readonly="dibuat"
          ></textarea>
          <small id="ket-transkrip">
            {{ angka(ukuran) }} / {{ angka(MAKS_TRANSKRIP_BYTE) }} byte. Transkrip dan catatan
            dikirim ke Claude. Transkrip tidak disimpan. Hapus dulu hal pribadi tamu.
          </small>
        </label>
      </div>
      <p v-if="ukuran > MAKS_TRANSKRIP_BYTE" role="alert">
        Transkrip terlalu panjang. Potong dulu sebelum membuat paket.
      </p>
      <button type="submit" class="btn" :class="{ go: !server.paket }" :disabled="!bolehBuat">
        {{ server.paket ? 'Buat ulang paket' : 'Buat paket terbit' }}
      </button>
    </form>
    <DialogBingkai v-if="konfirmasi" judul="Buat ulang paket?" @tutup="konfirmasi = false">
      <p>Paket yang ada akan ditimpa, termasuk ubahan yang belum disimpan. Kuota terpotong.</p>
      <div class="aksi-dialog">
        <button type="button" class="btn thin" data-fokus @click="konfirmasi = false">Batal</button>
        <button
          type="button"
          class="btn go"
          data-aksi="timpa"
          :disabled="!bolehBuat"
          @click="timpa"
        >
          Ya, buat ulang
        </button>
      </div>
    </DialogBingkai>

    <KotakKeadaan v-if="memproses" nada="proses" judul="Paket terbit sedang dibuat">
      <p role="status">
        Sedang menyusun paket terbit. Bisa lebih dari satu menit. Transkrip tidak disimpan.
      </p>
    </KotakKeadaan>
    <p v-else-if="data.membuat">Menunggu draf lain selesai dibuat.</p>
    <p v-if="entri.galat.paket" role="alert">{{ entri.galat.paket }}</p>

    <KotakKeadaan v-if="!isi" judul="Belum ada paket terbit." />
    <form v-else class="hasil" data-form="isi-paket" @submit.prevent="simpan">
      <div v-if="entri.bentrok.paket" data-uji="bentrok">
        <p role="alert">
          Paket terbit di server sudah berubah, sedangkan ubahan Anda belum disimpan. Pilih salah
          satu sebelum menyimpan.
        </p>
        <div class="baris">
          <button
            type="button"
            class="btn thin"
            data-aksi="pakai-server"
            :disabled="terkunci"
            @click="data.pakaiServer(id, 'paket')"
          >
            Pakai versi server (ubahan saya dibuang)
          </button>
          <button
            type="button"
            class="btn go"
            data-aksi="pakai-lokal"
            :disabled="terkunci"
            @click="data.pakaiLokal(id, 'paket')"
          >
            Pertahankan ubahan saya
          </button>
        </div>
      </div>
      <div v-if="berubah(entri, 'paket')" class="belum">
        <p role="status">Ada ubahan yang belum disimpan.</p>
        <button
          type="submit"
          class="btn simpan"
          :disabled="terkunci || entri.bentrok.paket || !berubah(entri, 'paket')"
        >
          Simpan ubahan
        </button>
      </div>
      <p v-if="angkaLain" class="cek">cek angka ini: {{ angkaLain }}</p>
      <p v-if="pesan" role="status">{{ pesan }}</p>
      <p v-if="judulDiganti" role="status">{{ judulDiganti }}</p>

      <div class="dua">
        <ul class="saluran">
          <li v-for="s in daftarSaluran" :key="s.kunci">
            <button
              type="button"
              :data-saluran="s.kunci"
              :aria-pressed="saluran === s.kunci"
              @click="saluran = s.kunci"
            >
              <b>{{ s.nama }}</b>
              <span class="mono" :class="{ cek: s.lebih }">
                <span v-if="s.lebih" aria-hidden="true">▲ </span>{{ s.hitung }}
              </span>
              <small v-if="s.berubah">Belum disimpan</small>
            </button>
          </li>
        </ul>

        <div>
          <div
            v-for="b in bidang"
            v-show="saluran === kelompok(b)"
            :key="b.kunci"
            class="satu"
            :data-bidang="b.kunci"
          >
            <label>
              {{ b.nama }}
              <textarea
                :value="b.teks"
                :rows="b.judul ? 2 : b.kunci === 'deskripsi' ? 12 : 7"
                :readonly="terkunci"
                @input="b.ubah(($event.target as HTMLTextAreaElement).value)"
              ></textarea>
            </label>
            <small data-uji="hitung" class="mono">
              {{ angka(b.huruf)
              }}<template v-if="b.batas !== null"> / {{ angka(b.batas) }}</template>
              huruf
            </small>
            <p v-if="b.batas !== null && b.huruf > b.batas" class="lebih">
              ▲ kelebihan {{ angka(b.huruf - b.batas) }} huruf
            </p>
            <p v-if="b.cek" class="cek">cek angka ini: {{ b.cek }}</p>
            <div class="baris">
              <button
                type="button"
                class="btn"
                :class="{ go: !b.judul }"
                data-aksi="salin"
                :aria-label="`Salin ${b.nama}`"
                @click="salin(b.teks, b.nama)"
              >
                Salin
              </button>
              <button
                v-if="b.judul"
                type="button"
                class="btn"
                data-aksi="pakai-judul"
                :aria-label="`Pakai judul ini: ${b.nama}`"
                :disabled="episode.sibuk || !b.teks.trim()"
                @click="pakaiJudul(b.teks.trim())"
              >
                Pakai judul ini
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  </section>
</template>

<style scoped src="./draf.css"></style>
<style scoped>
.bahan {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 24px;
}
.hasil {
  margin-top: 24px;
  padding-top: 18px;
  border-top: 2px solid var(--ink);
}
.dua {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 32px;
  align-items: start;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.saluran button {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  width: 100%;
  min-height: 56px;
  padding: 8px 12px;
  border: 0;
  border-bottom: 1px solid var(--hair);
  border-radius: var(--sudut-kecil);
  text-align: left;
  font-weight: 400;
}
.saluran button[aria-pressed='true'] .cek {
  color: inherit;
}
.satu {
  margin-bottom: 1.25rem;
}
.lebih {
  margin: 0.25rem 0;
}
@container halaman (max-width: 900px) {
  .bahan,
  .dua {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
