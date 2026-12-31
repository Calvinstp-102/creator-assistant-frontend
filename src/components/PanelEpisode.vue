<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { api, type Butir, type KalenderItem, type Tahap, type UbahanTahap } from '../api/klien'
import { angka, NAMA_STATUS, NAMA_TAHAP, tanggalData, waktuZona } from '../format'
import { useAkunStore } from '../stores/akun'
import { useDrafStore } from '../stores/draf'
import { useEpisodeStore } from '../stores/episode'
import { useKalenderStore } from '../stores/kalender'
import { hariIniDi } from '../jadwal'
import DrafKerangka from './DrafKerangka.vue'
import DrafPaket from './DrafPaket.vue'
import NavHalaman from './NavHalaman.vue'

const MAKS_BUTIR = 30
const BARIS = [
  ['views', 'Penayangan'],
  ['menit_ditonton', 'Waktu tonton (menit)'],
  ['sub_masuk', 'Subscriber didapat'],
] as const

const emit = defineEmits<{ ubah: [item: KalenderItem] }>()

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

/** Hapus, tambah butir, dan ubah tenggat hanya tampil dalam mode ubah. */
const modeUbah = ref(false)
watch(
  () => data.item?.id,
  () => (modeUbah.value = false),
)
/** Tahap yang terbuka: yang pertama belum selesai; sesudah terbit hanya klip dan bagikan. */
const aktif = computed(
  () =>
    items.value.find(
      (t) =>
        !t.selesai_pada &&
        (data.item?.status !== 'terbit' || t.tahap === 'klip' || t.tahap === 'bagikan'),
    )?.tahap,
)
const lewat = (t: Tahap) =>
  !t.selesai_pada &&
  data.item?.status !== 'terbit' &&
  data.item?.status !== 'batal' &&
  t.tenggat < hariIniDi(akun.pengguna?.zona_waktu)
/** true bila berhasil. Daftar dimuat ulang sebelum aksi berikutnya diizinkan. */
function aksiTahap(aksi: (id: number) => Promise<unknown>): Promise<boolean> {
  const id = data.item?.id
  if (id === undefined) return Promise.resolve(false)
  return data.jalankan(async () => {
    await aksi(id)
    // Papan membaca tahap dari jawaban kalender, jadi ikut disegarkan.
    if (data.item?.id === id) await Promise.all([data.muatTahap(), kalender.muatPapan()])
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

/** Tab hanya dipakai di layar sempit; di layar lebar ketiga bangku tampil berdampingan. */
const TAB = ['Persiapan', 'Kerangka', 'Paket terbit']
const tab = ref(0)
watch(
  () => data.item?.id,
  () => (tab.value = 0),
)

function tandaiTerbit() {
  const id = data.item?.id
  if (id !== undefined) void data.jalankan(() => kalender.ubah(id, { status: 'terbit' }))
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
    <header>
      <div>
        <h2 id="judul-panel" ref="judulPanel" tabindex="-1">
          Detail episode: {{ data.item.judul }}
        </h2>
        <p class="kecil">
          {{ NAMA_STATUS[data.item.status] }}. Jadwal:
          {{ data.item.jadwal_pada ? tanggalData(data.item.jadwal_pada) : '-' }}.
        </p>
      </div>
      <div class="alat">
        <button type="button" data-aksi="ubah-jadwal" @click="emit('ubah', data.item)">
          Ubah jadwal
        </button>
        <button
          v-if="data.item.status === 'ide' || data.item.status === 'dijadwalkan'"
          type="button"
          data-aksi="panel-terbit"
          :disabled="data.sibuk"
          @click="tandaiTerbit"
        >
          Tandai terbit
        </button>
        <button type="button" data-aksi="tutup-panel" @click="data.tutup">Tutup detail</button>
      </div>
    </header>
    <p v-if="data.galat" role="alert">{{ data.galat }}</p>

    <div class="tab">
      <button
        v-for="(nama, i) in TAB"
        :key="nama"
        type="button"
        :aria-pressed="tab === i"
        @click="tab = i"
      >
        {{ nama }}
      </button>
    </div>

    <div class="bangku">
      <div class="meja" :class="{ pilih: tab === 0 }">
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

          <button
            v-if="items.length"
            type="button"
            data-aksi="mode-ubah"
            :aria-pressed="modeUbah"
            @click="modeUbah = !modeUbah"
          >
            {{ modeUbah ? 'Selesai mengubah' : 'Ubah persiapan' }}
          </button>

          <ul class="tahap">
            <li v-for="t in items" :key="`${data.item.id}-${t.tahap}`" :data-tahap="t.tahap">
              <details :open="t.tahap === aktif">
                <summary>
                  <h4>{{ NAMA_TAHAP[t.tahap] }}</h4>
                  <span :class="{ merah: lewat(t) }">
                    Tenggat: {{ tanggalData(t.tenggat) }}.
                    <template v-if="t.selesai_pada">Sudah selesai.</template>
                    <template v-else-if="lewat(t)">Lewat tenggat.</template>
                  </span>
                </summary>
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
                <form
                  v-show="modeUbah"
                  class="baris"
                  data-form="tenggat"
                  @submit.prevent="simpanTenggat(t)"
                >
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
                  <li v-for="(butir, i) in t.daftar_periksa" :key="i" class="baris butir">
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
                      v-show="modeUbah"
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
                  v-show="modeUbah"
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
              </details>
            </li>
          </ul>
        </template>
      </div>

      <div v-if="entriDraf" :key="data.item.id" class="draf">
        <div class="status-draf">
          <p v-if="entriDraf.keadaan.memuat" role="status">Memuat draf...</p>
          <template v-if="entriDraf.keadaan.galat">
            <p role="alert">{{ entriDraf.keadaan.galat }}</p>
            <button type="button" data-aksi="ulang-draf" @click="draf.muat(data.item.id)">
              Coba lagi
            </button>
          </template>
          <template v-if="entriDraf.keadaan.isi && kuotaDraf">
            <p data-uji="kuota-draf" class="kecil">
              Sisa kuota (bersama chat): {{ sisa(kuotaDraf.harian) }} dari
              {{ angka(kuotaDraf.harian.batas) }} hari ini, {{ sisa(kuotaDraf.bulanan) }} dari
              {{ angka(kuotaDraf.bulanan.batas) }} bulan ini. Tiap draf memakai satu.
            </p>
            <p v-if="!entriDraf.keadaan.isi.data.tersedia" role="note">
              Draf baru belum bisa dibuat: kuota habis atau layanan AI belum siap.
            </p>
          </template>
        </div>
        <template v-if="entriDraf.keadaan.isi && kuotaDraf">
          <div class="meja" :class="{ pilih: tab === 1 }">
            <DrafKerangka :id="data.item.id" />
          </div>
          <div class="meja" :class="{ pilih: tab === 2 }">
            <DrafPaket :id="data.item.id" />
          </div>
        </template>
      </div>
    </div>

    <div v-if="data.item.status === 'terbit'" class="sesudah">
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
    </div>
  </section>
</template>

<style scoped>
.panel {
  margin-top: 1rem;
  background: var(--kertas);
  border: 2px solid var(--fokus);
  border-radius: var(--sudut);
  overflow-wrap: anywhere;
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1.5rem;
  padding: 0.8rem 1rem;
  border-bottom: 1px solid var(--bingkai);
}
header h2,
header p {
  margin: 0;
}
.alat {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.panel > [role='alert'] {
  margin: 0.75rem 1rem;
}
.tab {
  display: none;
}
.bangku {
  display: grid;
  grid-template-columns: 23rem minmax(0, 1fr);
}
.bangku > .meja {
  border-right: 1px solid var(--bingkai);
}
.meja {
  min-width: 0;
  padding: 0 1rem 1rem;
}
.draf {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  grid-template-rows: auto 1fr;
}
.status-draf {
  grid-column: 1 / -1;
  padding: 0 1rem;
}
.draf .meja + .meja {
  border-left: 1px solid var(--bingkai);
}
.sesudah {
  border-top: 1px solid var(--bingkai);
  padding: 0 1rem 1rem;
}
ul {
  list-style: none;
  padding: 0;
}
.tahap > li {
  border-bottom: 1px solid var(--garis);
  padding-bottom: 0.5rem;
}
summary {
  min-height: 44px;
  padding: 0.5rem 0;
  cursor: pointer;
}
summary h4 {
  display: inline;
  margin-right: 0.5rem;
}
.baris {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  margin: 0.25rem 0;
}
.butir {
  flex-wrap: nowrap;
}
.butir label {
  flex: 1;
  min-width: 0;
}
.sesudah button {
  margin-right: 0.5rem;
}
@media (max-width: 1100px) {
  .bangku,
  .draf {
    display: block;
  }
  .bangku > .meja,
  .draf .meja + .meja {
    border: 0;
  }
  .meja {
    display: none;
  }
  .meja.pilih {
    display: block;
  }
  .tab {
    display: flex;
  }
  .tab button {
    flex: 1;
    border-width: 0 1px 1px 0;
    border-radius: 0;
    font-family: var(--sempit);
  }
  .tab [aria-pressed='true'] {
    background: var(--kopi);
    color: var(--kertas);
  }
}
</style>
