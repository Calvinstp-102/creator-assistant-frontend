<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { api, type Butir, type Tahap, type UbahanTahap } from '../api/klien'
import { angka, NAMA_STATUS, NAMA_TAHAP, tanggalData, waktuZona } from '../format'
import { useAkunStore } from '../stores/akun'
import { useDrafStore } from '../stores/draf'
import { useEpisodeStore } from '../stores/episode'
import { useKalenderStore } from '../stores/kalender'
import DrafKerangka from './DrafKerangka.vue'
import DrafPaket from './DrafPaket.vue'
import NavHalaman from './NavHalaman.vue'

const MAKS_BUTIR = 30
const BARIS = [
  ['views', 'Views'],
  ['menit_ditonton', 'Menit ditonton'],
  ['sub_masuk', 'Subscriber masuk'],
] as const

const data = useEpisodeStore()
const akun = useAkunStore()
const kalender = useKalenderStore()
const draf = useDrafStore()

watch(
  () => data.item?.id,
  (id) => {
    if (id !== undefined) void draf.muat(id)
  },
  { immediate: true },
)
const entriDraf = computed(() => (data.item ? draf.daftar[data.item.id] : undefined))
const kuotaDraf = computed(() => entriDraf.value?.keadaan.isi?.data.kuota)
const sisa = (h: { terpakai: number; batas: number }) => angka(Math.max(0, h.batas - h.terpakai))

/** Ketikan yang belum disimpan, per tahap. */
const butirBaru = ref<Record<string, string>>({})
const tenggatBaru = ref<Record<string, string>>({})
watch(
  () => data.item?.id,
  () => {
    butirBaru.value = {}
    tenggatBaru.value = {}
  },
)
// Jadwal digeser: ketikan tenggat lama tidak berlaku lagi.
watch(
  () => data.item?.jadwal_pada,
  () => (tenggatBaru.value = {}),
)

const judulPanel = useTemplateRef<HTMLElement>('judulPanel')
defineExpose({ fokus: () => judulPanel.value?.focus() })

const items = computed(() => data.tahap.isi?.data.items ?? [])
const bolehSiapkan = computed(
  () =>
    data.item?.status === 'dijadwalkan' &&
    !!data.item.jadwal_pada &&
    data.tahap.isi !== null &&
    !items.value.some((t) => t.tahap !== 'klip' && t.tahap !== 'bagikan'),
)
const terkunci = computed(() => data.sibuk || data.tahap.memuat)

/** true bila berhasil. Daftar dimuat ulang sebelum aksi berikutnya diizinkan. */
function aksiTahap(aksi: (id: number) => Promise<unknown>): Promise<boolean> {
  const id = data.item?.id
  if (id === undefined) return Promise.resolve(false)
  return data.jalankan(async () => {
    await aksi(id)
    if (data.item?.id === id) await data.muatTahap()
  })
}

const ubahTahap = (t: Tahap, isi: UbahanTahap) => aksiTahap((id) => api.ubahTahap(id, t.tahap, isi))

/** Centang mengikuti data server, jadi kembalikan dulu sampai jawaban datang. */
function centang(peristiwa: Event): boolean {
  const isian = peristiwa.target as HTMLInputElement
  const diminta = isian.checked
  isian.checked = !diminta
  return diminta
}

function centangButir(t: Tahap, urutan: number, peristiwa: Event) {
  const selesai = centang(peristiwa)
  const daftar_periksa = t.daftar_periksa.map((b: Butir, i) =>
    i === urutan ? { ...b, selesai } : b,
  )
  void ubahTahap(t, { daftar_periksa })
}

const hapusButir = (t: Tahap, urutan: number) =>
  ubahTahap(t, { daftar_periksa: t.daftar_periksa.filter((_, i) => i !== urutan) })

async function tambahButir(t: Tahap) {
  const teks = (butirBaru.value[t.tahap] ?? '').trim()
  if (!teks) return
  const daftar_periksa = [...t.daftar_periksa, { teks, selesai: false }]
  if (await ubahTahap(t, { daftar_periksa })) delete butirBaru.value[t.tahap]
}

async function simpanTenggat(t: Tahap) {
  const tenggat = tenggatBaru.value[t.tahap]
  if (!tenggat || tenggat === t.tenggat) return
  if (await ubahTahap(t, { tenggat })) delete tenggatBaru.value[t.tahap]
}

async function pilihVideo(video_id: number | null) {
  const id = data.item?.id
  if (id === undefined) return
  if (await data.jalankan(() => kalender.ubah(id, { video_id }))) data.memilih = false
}

const siapkan = () => aksiTahap((id) => api.siapkanTahap(id))

const hari = computed(() => [
  { nama: 'Hari ke-1', isi: data.angka.isi?.data.hari1 ?? null },
  { nama: 'Hari ke-7', isi: data.angka.isi?.data.hari7 ?? null },
])
const judulVideo = (judul: string | null) => judul ?? 'Video tanpa judul'
</script>

<template>
  <section v-if="data.item" class="panel" aria-labelledby="judul-panel">
    <h2 id="judul-panel" ref="judulPanel" tabindex="-1">Detail episode: {{ data.item.judul }}</h2>
    <p>
      {{ NAMA_STATUS[data.item.status] }}. Jadwal:
      {{ data.item.jadwal_pada ? tanggalData(data.item.jadwal_pada) : '-' }}.
    </p>
    <button type="button" data-aksi="tutup-panel" @click="data.tutup">Tutup detail</button>
    <p v-if="data.galat" role="alert">{{ data.galat }}</p>

    <h3>Persiapan</h3>
    <p v-if="data.tahap.memuat" role="status">Memuat persiapan...</p>
    <template v-if="data.tahap.galat">
      <p role="alert">{{ data.tahap.galat }}</p>
      <button type="button" data-aksi="ulang-tahap" @click="data.muatTahap">Coba lagi</button>
    </template>
    <template v-if="data.tahap.isi">
      <p v-if="!items.length">Belum ada persiapan.</p>
      <button
        v-if="bolehSiapkan"
        type="button"
        data-aksi="siapkan"
        :disabled="terkunci"
        @click="siapkan"
      >
        Siapkan persiapan
      </button>
      <p v-else-if="!items.length && data.item.status !== 'terbit'">
        Persiapan hanya untuk episode berstatus Dijadwalkan yang punya jadwal.
      </p>

      <ul class="tahap">
        <li v-for="t in items" :key="t.tahap" :data-tahap="t.tahap">
          <h4>{{ NAMA_TAHAP[t.tahap] }}</h4>
          <p>
            Tenggat: {{ tanggalData(t.tenggat) }}.
            <template v-if="t.selesai_pada">Sudah selesai.</template>
          </p>
          <label>
            <input
              type="checkbox"
              data-aksi="selesai"
              :checked="t.selesai_pada !== null"
              :disabled="terkunci"
              @change="ubahTahap(t, { selesai: centang($event) })"
            />
            Tahap {{ NAMA_TAHAP[t.tahap] }} selesai
          </label>
          <form class="baris" data-form="tenggat" @submit.prevent="simpanTenggat(t)">
            <label>
              Ubah tenggat {{ NAMA_TAHAP[t.tahap] }}
              <input
                type="date"
                name="tenggat"
                required
                :value="tenggatBaru[t.tahap] ?? t.tenggat"
                @input="tenggatBaru[t.tahap] = ($event.target as HTMLInputElement).value"
              />
            </label>
            <button type="submit" :disabled="terkunci">Simpan tenggat</button>
          </form>

          <p v-if="!t.daftar_periksa.length">Daftar periksa kosong.</p>
          <ul v-else>
            <li v-for="(butir, i) in t.daftar_periksa" :key="i" class="baris">
              <label>
                <input
                  type="checkbox"
                  data-aksi="butir"
                  :checked="butir.selesai"
                  :disabled="terkunci"
                  @change="centangButir(t, i, $event)"
                />
                {{ butir.teks }}
              </label>
              <button
                type="button"
                data-aksi="hapus-butir"
                :aria-label="`Hapus butir ${butir.teks}`"
                :disabled="terkunci"
                @click="hapusButir(t, i)"
              >
                Hapus
              </button>
            </li>
          </ul>
          <form
            v-if="t.daftar_periksa.length < MAKS_BUTIR"
            class="baris"
            data-form="butir"
            @submit.prevent="tambahButir(t)"
          >
            <label>
              Butir baru {{ NAMA_TAHAP[t.tahap] }}
              <input v-model="butirBaru[t.tahap]" name="butir" maxlength="200" required />
            </label>
            <button type="submit" :disabled="terkunci">Tambah</button>
          </form>
        </li>
      </ul>
    </template>

    <template v-if="entriDraf">
      <p v-if="entriDraf.keadaan.memuat" role="status">Memuat draf...</p>
      <template v-if="entriDraf.keadaan.galat">
        <p role="alert">{{ entriDraf.keadaan.galat }}</p>
        <button type="button" data-aksi="ulang-draf" @click="draf.muat(data.item.id)">
          Coba lagi
        </button>
      </template>
      <div v-if="entriDraf.keadaan.isi && kuotaDraf" :key="data.item.id">
        <p data-uji="kuota-draf">
          Sisa kuota (bersama chat): {{ sisa(kuotaDraf.harian) }} dari
          {{ angka(kuotaDraf.harian.batas) }} hari ini, {{ sisa(kuotaDraf.bulanan) }} dari
          {{ angka(kuotaDraf.bulanan.batas) }} bulan ini. Tiap draf memakai satu.
        </p>
        <p v-if="!entriDraf.keadaan.isi.data.tersedia">
          Draf baru belum bisa dibuat: kuota habis atau layanan AI belum siap.
        </p>
        <DrafKerangka :id="data.item.id" />
        <DrafPaket :id="data.item.id" />
      </div>
    </template>

    <template v-if="data.item.status === 'terbit'">
      <h3>Sesudah terbit</h3>
      <p v-if="data.angka.memuat" role="status">Memuat angka...</p>
      <template v-if="data.angka.galat">
        <p role="alert">{{ data.angka.galat }}</p>
        <button type="button" data-aksi="ulang-angka" @click="data.muatAngka">Coba lagi</button>
      </template>

      <template v-if="data.angka.isi">
        <p v-if="!data.angka.isi.data.video">Belum ada video dipilih.</p>
        <template v-else>
          <p>Video: {{ judulVideo(data.angka.isi.data.video.judul) }}</p>
          <table>
            <caption>
              Angka hari itu saja, bukan jumlah sejak terbit. Tanggal mengikuti waktu Pasifik.
            </caption>
            <thead>
              <tr>
                <th scope="col">Angka</th>
                <th v-for="h in hari" :key="h.nama" scope="col">
                  {{ h.nama }} ({{ h.isi ? tanggalData(h.isi.tanggal, 'short') : '-' }})
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="[kunci, nama] in BARIS" :key="kunci">
                <th scope="row">{{ nama }}</th>
                <td v-for="h in hari" :key="h.nama">{{ angka(h.isi?.[kunci]) }}</td>
              </tr>
            </tbody>
          </table>
          <p>
            {{
              data.angka.isi.meta.data_sampai
                ? `Data sampai ${tanggalData(data.angka.isi.meta.data_sampai)}.`
                : 'Belum ada data dari YouTube.'
            }}
          </p>
        </template>
      </template>

      <template v-if="!data.memilih">
        <button
          type="button"
          data-aksi="pilih-video"
          :disabled="data.sibuk"
          @click="data.bukaPilihan"
        >
          {{ data.item.video_id === null ? 'Pilih video' : 'Ganti video' }}
        </button>
        <button
          v-if="data.item.video_id !== null"
          type="button"
          data-aksi="lepas-video"
          :disabled="data.sibuk"
          @click="pilihVideo(null)"
        >
          Lepas video
        </button>
      </template>
      <template v-else>
        <h4>Pilih video YouTube</h4>
        <button type="button" data-aksi="tutup-video" @click="data.memilih = false">
          Batal memilih
        </button>
        <p v-if="data.kanal.memuat" role="status">Memuat kanal...</p>
        <template v-if="data.kanal.galat">
          <p role="alert">{{ data.kanal.galat }}</p>
          <button type="button" data-aksi="ulang-kanal" @click="data.bukaPilihan">Coba lagi</button>
        </template>
        <template v-if="data.kanal.isi">
          <p v-if="!data.kanal.isi.data.length">
            Belum ada kanal. <RouterLink to="/kanal">Sambungkan kanal</RouterLink>
          </p>
          <label v-else-if="data.kanal.isi.data.length > 1">
            Kanal
            <select
              name="kanal"
              :value="data.kanalId"
              @change="data.pilihKanal(Number(($event.target as HTMLSelectElement).value))"
            >
              <option v-for="k in data.kanal.isi.data" :key="k.id" :value="k.id">
                {{ k.judul ?? 'Kanal tanpa judul' }}
              </option>
            </select>
          </label>
        </template>

        <template v-if="data.kanalId !== null">
          <p v-if="data.video.memuat" role="status">Memuat video...</p>
          <template v-if="data.video.galat">
            <p role="alert">{{ data.video.galat }}</p>
            <button type="button" data-aksi="ulang-video" @click="data.muatVideo()">
              Coba lagi
            </button>
          </template>
          <template v-if="data.video.isi">
            <p v-if="!data.video.isi.data.items.length">Belum ada video di kanal ini.</p>
            <template v-else>
              <ul>
                <li v-for="v in data.video.isi.data.items" :key="v.id" class="baris">
                  <span>
                    {{ judulVideo(v.judul) }}
                    <small v-if="v.terbit_pada">
                      {{ waktuZona(v.terbit_pada, akun.pengguna?.zona_waktu, false) }}
                    </small>
                  </span>
                  <button
                    type="button"
                    data-aksi="video"
                    :aria-label="`Pilih ${judulVideo(v.judul)}`"
                    :disabled="data.sibuk"
                    @click="pilihVideo(v.id)"
                  >
                    Pilih
                  </button>
                </li>
              </ul>
              <NavHalaman
                :halaman="data.video.isi.data.halaman"
                :total-halaman="data.video.isi.data.total_halaman"
                :total="data.video.isi.data.total"
                :sibuk="data.video.memuat"
                @ke="data.muatVideo"
              />
            </template>
          </template>
        </template>
      </template>
    </template>
  </section>
</template>

<style scoped>
.panel {
  max-width: 40rem;
  border: 1px solid #e7e7e7;
  padding: 0 0.75rem 0.75rem;
  overflow-wrap: anywhere;
}
ul {
  list-style: none;
  padding: 0;
}
.tahap > li {
  border-bottom: 1px solid #e7e7e7;
  padding-bottom: 0.5rem;
}
.baris {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  margin: 0.25rem 0;
}
input:not([type='date']):not([type='checkbox']),
select {
  max-width: 100%;
}
table {
  border-collapse: collapse;
  width: 100%;
}
th,
td {
  border: 1px solid #e7e7e7;
  padding: 0.25rem 0.5rem;
  text-align: left;
}
button {
  margin-right: 0.5rem;
}
</style>
