<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { pesanGalat, STATUS_KALENDER, type KalenderItem, type StatusKalender } from '../api/klien'
import KalenderBulanan from '../components/KalenderBulanan.vue'
import NavHalaman from '../components/NavHalaman.vue'
import PanelEpisode from '../components/PanelEpisode.vue'
import { NAMA_STATUS, tanggalData } from '../format'
import { useAkunStore } from '../stores/akun'
import { useEpisodeStore } from '../stores/episode'
import { useKalenderStore } from '../stores/kalender'

const data = useKalenderStore()
const akun = useAkunStore()
const episode = useEpisodeStore()
const panel = useTemplateRef('panel')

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
const galat = ref('')

const hariIni = computed(() =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: akun.pengguna?.zona_waktu ?? 'Asia/Jakarta',
  }).format(new Date()),
)

const isianJudul = useTemplateRef<HTMLInputElement>('isianJudul')

function batal() {
  diubah.value = null
  form.value = formKosong()
}

function tambahPada(tanggal: string) {
  batal()
  konfirmasi.value = undefined
  form.value.jadwal_pada = tanggal
  // Pengingat hanya untuk yang dijadwalkan; tanggal lampau tidak perlu diingatkan.
  if (tanggal >= hariIni.value) form.value.status = 'dijadwalkan'
  isianJudul.value?.focus()
}

function ubah(item: KalenderItem) {
  diubah.value = item.id
  konfirmasi.value = undefined
  form.value = {
    judul: item.judul,
    jadwal_pada: item.jadwal_pada ?? '',
    status: item.status,
    terbit_pada: item.terbit_pada ?? '',
  }
  isianJudul.value?.focus()
}

async function detail(item: KalenderItem) {
  void episode.buka(item)
  await nextTick()
  panel.value?.fokus()
}

/** Dari kalender bulanan: ubah seperti biasa, sekaligus tampilkan detailnya. */
function bukaItem(item: KalenderItem) {
  void episode.buka(item)
  ubah(item)
}

// Judul diganti dari panel ("Pakai judul ini"): form ubah jangan menimpanya dengan judul lama.
watch(
  () => [episode.item?.id, episode.item?.judul] as const,
  ([id, judul], [idLama, judulLama]) => {
    if (id === idLama && id === diubah.value && form.value.judul === judulLama) {
      form.value.judul = judul ?? ''
    }
  },
)

/** true bila berhasil. */
async function jalankan(aksi: () => Promise<void>): Promise<boolean> {
  mengirim.value = true
  galat.value = ''
  const berhasil = await aksi().then(
    () => true,
    (e: unknown) => {
      galat.value = pesanGalat(e)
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
  if (await jalankan(() => (id === null ? data.buat(isi) : data.ubah(id, isi)))) batal()
}

async function hapus(id: number) {
  if (!(await jalankan(() => data.hapus(id)))) return
  konfirmasi.value = undefined
  if (diubah.value === id) batal()
}

onMounted(() => {
  episode.tutup()
  return data.buka(hariIni.value.slice(0, 7))
})
onUnmounted(episode.tutup)
</script>

<template>
  <main>
    <h1>Kalender</h1>
    <p v-if="galat" role="alert">{{ galat }}</p>

    <form @submit.prevent="simpan">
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
      <button type="submit" :disabled="mengirim">Simpan</button>
      <button v-if="diubah !== null" type="button" data-aksi="batal-ubah" @click="batal">
        Batal
      </button>
    </form>

    <PanelEpisode ref="panel" />

    <KalenderBulanan
      v-if="data.bulan"
      :bulan="data.bulan"
      :hari-ini="hariIni"
      :items="data.sebulan.isi?.data.items ?? []"
      :momen="data.sebulan.isi?.data.momen ?? []"
      :target="data.sebulan.isi?.data.target ?? null"
      :memuat="data.sebulan.memuat"
      :galat="data.sebulan.galat"
      :kosong="data.sebulan.isi?.meta.kecukupan === 'kosong'"
      :terpotong="data.sebulan.isi?.data.terpotong ?? false"
      @pindah="data.bukaBulan"
      @tambah="tambahPada"
      @ubah="bukaItem"
      @ulang="data.muatBulan"
    />

    <section aria-labelledby="judul-daftar" :aria-busy="data.daftar.memuat">
      <h2 id="judul-daftar">Daftar episode</h2>
      <p v-if="data.daftar.memuat" role="status">Memuat kalender...</p>
      <template v-if="data.daftar.galat">
        <p role="alert">{{ data.daftar.galat }}</p>
        <button type="button" data-aksi="ulang" @click="data.muat">Coba lagi</button>
      </template>

      <template v-if="data.daftar.isi">
        <p v-if="data.daftar.isi.meta.kecukupan === 'kosong'">Belum ada episode.</p>
        <template v-else>
          <ul>
            <li v-for="item in data.daftar.isi.data.items" :key="item.id">
              <h3>{{ item.judul }}</h3>
              <p>
                {{ NAMA_STATUS[item.status] }}. Jadwal:
                {{ item.jadwal_pada ? tanggalData(item.jadwal_pada) : '-' }}.
                <template v-if="item.terbit_pada">
                  Terbit: {{ tanggalData(item.terbit_pada) }}.
                </template>
              </p>
              <template v-if="konfirmasi === item.id">
                <p>Hapus "{{ item.judul }}"? Tidak bisa dibatalkan.</p>
                <button type="button" data-aksi="ya" :disabled="mengirim" @click="hapus(item.id)">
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
                  @click="jalankan(() => data.ubah(item.id, { status: 'terbit' }))"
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
    </section>
  </main>
</template>

<style scoped>
main {
  max-width: 60rem;
}
form,
section[aria-labelledby='judul-daftar'] {
  max-width: 40rem;
}
form label {
  display: block;
  margin-bottom: 0.5rem;
}
input:not([type='date']),
select {
  max-width: 100%;
}
/* Gaya daftar di bawah berlaku untuk halaman ini saja, bukan isi kalender bulanan. */
ul {
  list-style: none;
  padding: 0;
}
li {
  border-bottom: 1px solid #e7e7e7;
  padding-bottom: 0.5rem;
  overflow-wrap: anywhere;
}
button {
  margin-right: 0.5rem;
}
</style>
