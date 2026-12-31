<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { pesanGalat, STATUS_KALENDER, type KalenderItem, type StatusKalender } from '../api/klien'
import NavHalaman from '../components/NavHalaman.vue'
import PanelEpisode from '../components/PanelEpisode.vue'
import PapanKalender from '../components/PapanKalender.vue'
import { NAMA_STATUS, tanggalData } from '../format'
import { gabung, hariIniDi, tambahHari } from '../jadwal'
import { useAkunStore } from '../stores/akun'
import { useEpisodeStore } from '../stores/episode'
import { HARI_PAPAN, useKalenderStore } from '../stores/kalender'

const data = useKalenderStore()
const akun = useAkunStore()
const episode = useEpisodeStore()
const panel = useTemplateRef('panel')
const rute = useRoute()

const formKosong = () => ({
  judul: '',
  jadwal_pada: '',
  status: 'ide' as StatusKalender,
  terbit_pada: '',
})
const form = ref(formKosong())
/** null berarti form dipakai untuk menambah. */
const diubah = ref<number | null>(null)
const konfirmasi = ref<number>()
const mengirim = ref(false)
/** Pesan ditampilkan di dekat tombol yang ditekan: form, atau kartu episode (ID-nya). */
const galat = ref<{ di: number | 'form'; pesan: string }>()

const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))

/** Daftar diurutkan dengan yang tanpa jadwal di atas, jadi semuanya ada di halaman pertama. */
const belumBerjadwal = computed(() => {
  const tampil = data.daftar.isi?.data
  const isi = tampil?.halaman === 1 ? tampil : data.pertama.isi?.data
  if (!isi) return []
  return isi.items.filter((i) => !i.jadwal_pada && !i.terbit_pada && i.status !== 'batal')
})

/** Yang lewat tenggat hanya ditambahkan ke papan yang memuat hari ini. */
const itemPapan = computed(() => {
  const items = data.papan.isi?.data.items ?? []
  const memuatHariIni =
    data.awalPapan <= hariIni.value && hariIni.value <= tambahHari(data.awalPapan, HARI_PAPAN - 1)
  return memuatHariIni ? gabung(items, data.tunggakan.isi?.data.items ?? []) : items
})

const isianJudul = useTemplateRef<HTMLInputElement>('isianJudul')

function batal() {
  diubah.value = null
  form.value = formKosong()
  if (galat.value?.di === 'form') galat.value = undefined
}

function tambahPada(tanggal: string) {
  batal()
  konfirmasi.value = undefined
  form.value.jadwal_pada = tanggal
  // Pengingat hanya untuk yang dijadwalkan; tanggal lampau tidak perlu diingatkan.
  if (tanggal >= hariIni.value) form.value.status = 'dijadwalkan'
  isianJudul.value?.focus()
}

const isianDari = (item: KalenderItem) => ({
  judul: item.judul,
  jadwal_pada: item.jadwal_pada ?? '',
  status: item.status,
  terbit_pada: item.terbit_pada ?? '',
})
/** Nilai server saat form diisi atau terakhir disegarkan. */
let asal = formKosong()

function ubah(item: KalenderItem) {
  if (galat.value?.di === 'form') galat.value = undefined
  diubah.value = item.id
  konfirmasi.value = undefined
  asal = isianDari(item)
  form.value = { ...asal }
  isianJudul.value?.focus()
}

async function detail(item: KalenderItem) {
  void episode.buka(item)
  await nextTick()
  panel.value?.fokus()
}

/** Dari papan: isi form ubah, sekaligus tampilkan detailnya. */
async function bukaItem(item: KalenderItem) {
  ubah(item)
  await detail(item)
}

// Item diubah dari panel atau daftar: form ubah jangan menimpanya dengan nilai lama.
// Status dan tanggal terbit selalu mengikuti server; ketikan judul dan jadwal dipertahankan.
watch(
  () => data.terubah,
  (item) => {
    if (!item || item.id !== diubah.value) return
    const baru = isianDari(item)
    if (form.value.judul === asal.judul) form.value.judul = baru.judul
    if (form.value.jadwal_pada === asal.jadwal_pada) form.value.jadwal_pada = baru.jadwal_pada
    if (baru.status !== asal.status) form.value.status = baru.status
    if (baru.terbit_pada !== asal.terbit_pada) form.value.terbit_pada = baru.terbit_pada
    asal = baru
  },
)

/** true bila berhasil. */
async function jalankan(di: number | 'form', aksi: () => Promise<void>): Promise<boolean> {
  mengirim.value = true
  galat.value = undefined
  const berhasil = await aksi().then(
    () => true,
    (e: unknown) => {
      galat.value = { di, pesan: pesanGalat(e) }
      return false
    },
  )
  mengirim.value = false
  return berhasil
}

async function simpan() {
  const { judul, jadwal_pada, status, terbit_pada } = form.value
  const isi = {
    judul,
    status,
    jadwal_pada: jadwal_pada || null,
    terbit_pada: status === 'terbit' ? terbit_pada || null : null,
  }
  const id = diubah.value
  if (await jalankan('form', () => (id === null ? data.buat(isi) : data.ubah(id, isi)))) batal()
}

async function hapus(id: number) {
  if (!(await jalankan(id, () => data.hapus(id)))) return
  konfirmasi.value = undefined
  if (diubah.value === id) batal()
}

onMounted(async () => {
  episode.tutup()
  await data.buka(hariIni.value)
  // Dari strip dasbor: ?episode=ID langsung membuka episodenya.
  const id = Number(rute.query.episode)
  const item = [...itemPapan.value, ...(data.daftar.isi?.data.items ?? [])].find((i) => i.id === id)
  if (item) await bukaItem(item)
})
onUnmounted(episode.tutup)
</script>

<template>
  <main>
    <h1>Jadwal</h1>
    <nav class="tautan-lain" aria-label="Terkait">
      <RouterLink to="/rencana">Rencana minggu ini</RouterLink>
      <RouterLink to="/laporan">Laporan mingguan</RouterLink>
    </nav>

    <PapanKalender
      v-if="data.awalPapan"
      :awal="data.awalPapan"
      :hari-ini="hariIni"
      :items="itemPapan"
      :momen="data.papan.isi?.data.momen ?? []"
      :target="data.papan.isi?.data.target ?? null"
      :memuat="data.papan.memuat"
      :galat="data.papan.galat"
      :terbuka="episode.item?.id ?? null"
      :terpotong="data.papan.isi?.data.terpotong ?? false"
      @pindah="data.bukaPapan"
      @tambah="tambahPada"
      @ubah="bukaItem"
      @ulang="data.muatPapan"
    />

    <template v-if="data.tunggakan.galat">
      <p role="alert">Episode yang lewat tenggat gagal dimuat. {{ data.tunggakan.galat }}</p>
      <button type="button" data-aksi="ulang-tunggakan" @click="data.muatPapan">Coba lagi</button>
    </template>
    <p v-if="data.tunggakan.isi?.data.terpotong" role="status">
      Lebih dari 50 episode lewat tenggat, hanya 50 yang diambil.
    </p>

    <div v-if="belumBerjadwal.length" class="nampan">
      <h2>Belum berjadwal</h2>
      <button
        v-for="item in belumBerjadwal"
        :key="item.id"
        type="button"
        data-aksi="belum-berjadwal"
        :aria-expanded="episode.item?.id === item.id"
        @click="bukaItem(item)"
      >
        {{ item.judul }}
      </button>
    </div>

    <form class="lembar isian" @submit.prevent="simpan">
      <h2>{{ diubah === null ? 'Tambah episode' : 'Ubah episode' }}</h2>
      <label
        >Judul <input ref="isianJudul" v-model="form.judul" name="judul" maxlength="200" required
      /></label>
      <label>Jadwal <input v-model="form.jadwal_pada" name="jadwal_pada" type="date" /></label>
      <label>
        Status
        <select v-model="form.status" name="status">
          <option v-for="s in STATUS_KALENDER" :key="s" :value="s">{{ NAMA_STATUS[s] }}</option>
        </select>
      </label>
      <label v-if="form.status === 'terbit'">
        Tanggal terbit (kosong berarti hari ini)
        <input v-model="form.terbit_pada" name="terbit_pada" type="date" :max="hariIni" />
      </label>
      <p v-if="galat?.di === 'form'" class="pesan" role="alert">{{ galat.pesan }}</p>
      <button type="submit" :disabled="mengirim">Simpan</button>
      <button v-if="diubah !== null" type="button" data-aksi="batal-ubah" @click="batal">
        Batal
      </button>
    </form>

    <PanelEpisode ref="panel" @ubah="ubah" />

    <section aria-labelledby="judul-daftar" :aria-busy="data.daftar.memuat">
      <details :open="!!data.daftar.galat">
        <summary><h2 id="judul-daftar">Daftar episode</h2></summary>
        <p v-if="data.daftar.memuat" role="status">Memuat kalender...</p>
        <template v-if="data.daftar.galat">
          <p role="alert">{{ data.daftar.galat }}</p>
          <button type="button" data-aksi="ulang" @click="data.muat">Coba lagi</button>
        </template>

        <template v-if="data.daftar.isi">
          <p v-if="data.daftar.isi.meta.kecukupan === 'kosong'">Belum ada episode.</p>
          <template v-else>
            <ul class="daftar-kartu">
              <li v-for="item in data.daftar.isi.data.items" :key="item.id" class="kartu">
                <h3>{{ item.judul }}</h3>
                <p>
                  {{ NAMA_STATUS[item.status] }}. Jadwal:
                  {{ item.jadwal_pada ? tanggalData(item.jadwal_pada) : '-' }}.
                  <template v-if="item.terbit_pada">
                    Terbit: {{ tanggalData(item.terbit_pada) }}.
                  </template>
                </p>
                <p v-if="galat?.di === item.id" role="alert">{{ galat.pesan }}</p>
                <template v-if="konfirmasi === item.id">
                  <p>Hapus "{{ item.judul }}"? Tidak bisa dibatalkan.</p>
                  <button
                    type="button"
                    class="bahaya"
                    data-aksi="ya"
                    :disabled="mengirim"
                    @click="hapus(item.id)"
                  >
                    Ya, hapus
                  </button>
                  <button type="button" :disabled="mengirim" @click="konfirmasi = undefined">
                    Batal
                  </button>
                </template>
                <template v-else>
                  <button
                    v-if="item.status === 'ide' || item.status === 'dijadwalkan'"
                    type="button"
                    data-aksi="terbit"
                    :disabled="mengirim"
                    @click="jalankan(item.id, () => data.ubah(item.id, { status: 'terbit' }))"
                  >
                    Tandai terbit
                  </button>
                  <button type="button" data-aksi="detail" @click="detail(item)">Detail</button>
                  <button type="button" data-aksi="ubah" :disabled="mengirim" @click="ubah(item)">
                    Ubah
                  </button>
                  <button
                    type="button"
                    data-aksi="hapus"
                    :disabled="mengirim"
                    @click="konfirmasi = item.id"
                  >
                    Hapus
                  </button>
                </template>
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
      </details>
    </section>
  </main>
</template>

<style scoped>
.nampan {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem 1rem;
  border: 1px dashed var(--bingkai);
  border-radius: var(--sudut);
  padding: 0.6rem 0.8rem;
  margin: 1rem 0;
}
.nampan h2 {
  margin: 0;
  font-size: 1.05rem;
}
.nampan button {
  border-left: 9px solid var(--garis);
  font: 600 1rem/1.2 var(--sempit);
  text-align: left;
}
.nampan button[aria-expanded='true'] {
  border-color: var(--fokus);
}
.isian {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0 1rem;
  margin-top: 1rem;
}
.isian h2 {
  width: 100%;
  margin: 0 0 0.5rem;
}
.isian .pesan {
  width: 100%;
}
.isian label:first-of-type {
  flex: 1 1 16rem;
}
.isian button {
  margin-bottom: 0.6rem;
}
summary {
  min-height: 44px;
  cursor: pointer;
}
summary h2 {
  display: inline-block;
}
li h3 {
  margin: 0;
}
li button {
  margin-right: 0.5rem;
}
</style>
