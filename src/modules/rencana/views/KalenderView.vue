<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat, type KalenderItem } from '../../../global/api'
import DialogEpisode from '../components/DialogEpisode.vue'
import DialogHapus from '../../../global/components/DialogHapus.vue'
import KalenderBulan from '../components/KalenderBulan.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import NavHalaman from '../../../global/components/NavHalaman.vue'
import PapanMinggu from '../components/PapanMinggu.vue'
import { NAMA_STATUS, tanggalData } from '../../../global/format'
import { agenda, bulanMinggu, gabung, hariIniDi, seninDari } from '../../../global/jadwal'
import { modulAktif } from '../../../global/app'
import { useAkunStore } from '../../akun/stores/akun'
import { useKalenderStore } from '../stores/kalender'

const data = useKalenderStore()
const akun = useAkunStore()
const papan = useTemplateRef('papan')
const judulEpisode = useTemplateRef<HTMLElement>('judulEpisode')
const router = useRouter()

type Dialog =
  | { jenis: 'baru'; tanggal: string }
  | { jenis: 'ubah'; item: KalenderItem; beriTanggal: boolean }
  | { jenis: 'hapus'; item: KalenderItem }
const dialog = ref<Dialog>()
const mengirim = ref(false)
/** Pesan ditampilkan di dekat tombol yang ditekan: dialog hapus, atau baris episode (ID-nya). */
const galat = ref<{ di: string; pesan: string }>()

const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))

/** Daftar diurutkan dengan yang tanpa jadwal di atas, jadi semuanya ada di halaman pertama. */
const belumBerjadwal = computed(() => {
  const tampil = data.daftar.isi?.data
  const isi = tampil?.halaman === 1 ? tampil : data.pertama.isi?.data
  if (!isi) return []
  return isi.items.filter((i) => !i.jadwal_pada && !i.terbit_pada && i.status !== 'batal')
})

/** Yang tampil di "Potongan lepas" tidak diulang di daftar; halaman dan total tetap dari server. */
const berjadwal = computed(() => {
  const lepas = new Set(belumBerjadwal.value.map((i) => i.id))
  return (data.daftar.isi?.data.items ?? []).filter((i) => !lepas.has(i.id))
})

/** Yang lewat tenggat hanya ditambahkan pada minggu yang memuat hari ini. */
const itemPapan = computed(() => {
  const items = data.papan.isi?.data.items ?? []
  return data.awalPapan === seninDari(hariIni.value)
    ? gabung(items, data.tunggakan.isi?.data.items ?? [])
    : items
})
const acara = computed(() => agenda(itemPapan.value, hariIni.value))
const momen = computed(() => data.papan.isi?.data.momen ?? [])

const halamanEpisode = (item: KalenderItem) => `/episode/${item.id}`
// Tanpa modul Episode tidak ada halaman episode: item dibuka di dialog ubah.
const adaEpisode = modulAktif('episode')
const detail = (item: KalenderItem) => (adaEpisode ? router.push(halamanEpisode(item)) : ubah(item))

function tambah(tanggal: string) {
  dialog.value = { jenis: 'baru', tanggal }
}
function ubah(item: KalenderItem, beriTanggal = false) {
  dialog.value = { jenis: 'ubah', item, beriTanggal }
}
function mintaHapus(item: KalenderItem) {
  galat.value = undefined
  dialog.value = { jenis: 'hapus', item }
}
function tutupDialog() {
  dialog.value = undefined
}

async function pindah(senin: string, keMinggu = false) {
  const selesai = data.bukaPapan(senin)
  if (keMinggu) {
    await nextTick()
    papan.value?.fokus()
  }
  await selesai
}

/** true bila berhasil. */
async function jalankan(di: string, aksi: () => Promise<void>): Promise<boolean> {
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

async function hapus(id: string) {
  if (!(await jalankan('hapus', () => data.hapus(id)))) return
  tutupDialog()
  // Tombol pembuka dialog ikut hilang bersama itemnya.
  await nextTick()
  judulEpisode.value?.focus()
}

function keterangan(item: KalenderItem): string {
  if (item.terbit_pada) return `Terbit ${tanggalData(item.terbit_pada)}`
  if (!item.jadwal_pada) return 'Belum ada tanggal'
  const awalan = item.status === 'batal' ? 'Dulu dijadwalkan' : 'Dijadwalkan'
  return `${awalan} ${tanggalData(item.jadwal_pada)}`
}

onMounted(async () => {
  const fokus = data.fokusJadwal
  data.fokusJadwal = false
  void data.buka(hariIni.value)
  if (!fokus) return
  await nextTick()
  papan.value?.fokus()
})
</script>

<template>
  <main>
    <PapanMinggu
      v-if="data.awalPapan"
      ref="papan"
      :awal="data.awalPapan"
      :hari-ini="hariIni"
      :acara="acara"
      :momen="momen"
      :target="data.papan.isi?.data.target ?? null"
      :memuat="data.papan.memuat"
      :galat="data.papan.galat"
      :terpotong="data.papan.isi?.data.terpotong ?? false"
      @pindah="pindah"
      @tambah="tambah"
      @buka="detail"
      @ulang="data.muatPapan"
    />

    <template v-if="data.tunggakan.galat">
      <p role="alert">Episode yang lewat tenggat gagal dimuat. {{ data.tunggakan.galat }}</p>
      <button type="button" data-aksi="ulang-tunggakan" @click="data.muatPapan">Coba lagi</button>
    </template>
    <p v-if="data.tunggakan.isi?.data.terpotong" role="status">
      Lebih dari 50 episode lewat tenggat, hanya 50 yang diambil.
    </p>

    <KalenderBulan
      v-if="data.awalPapan && !data.papan.galat"
      :bulan="bulanMinggu(data.awalPapan)"
      :hari-ini="hariIni"
      :acara="acara"
      :momen="momen"
      :aria-busy="data.papan.memuat"
      @pindah="pindah"
    />

    <section aria-labelledby="judul-daftar" :aria-busy="data.daftar.memuat">
      <h2 id="judul-daftar" ref="judulEpisode" tabindex="-1">Episode</h2>
      <p v-if="data.daftar.memuat" role="status">Memuat episode...</p>
      <KotakKeadaan v-if="data.daftar.galat" nada="gagal" judul="Daftar episode gagal dimuat">
        <p role="alert">{{ data.daftar.galat }}</p>
        <template #aksi>
          <button type="button" class="btn" data-aksi="ulang" @click="data.muat">Coba lagi</button>
        </template>
      </KotakKeadaan>

      <template v-if="data.daftar.isi">
        <KotakKeadaan v-if="data.daftar.isi.meta.kecukupan === 'kosong'" judul="Belum ada episode.">
          <p>Mulai dari satu episode, atau susun rencana minggu depan.</p>
          <template #aksi>
            <button type="button" class="btn utama" @click="tambah('')">Episode baru</button>
          </template>
        </KotakKeadaan>
        <template v-else>
          <p v-if="!berjadwal.length">
            Episode di halaman ini belum bertanggal, ada di Potongan lepas di bawah.
          </p>
          <ul class="baris-episode">
            <li v-for="item in berjadwal" :key="item.id">
              <div class="nama">
                <RouterLink
                  v-if="adaEpisode"
                  class="judul"
                  data-aksi="detail"
                  :to="halamanEpisode(item)"
                >
                  {{ item.judul }}
                </RouterLink>
                <span v-else class="judul">{{ item.judul }}</span>
                <span class="redup">{{ keterangan(item) }}</span>
              </div>
              <span class="tag" :class="item.status === 'terbit' ? 'ink' : 'soft'">
                <span v-if="item.status === 'terbit'" aria-hidden="true">✓</span>
                <span v-if="item.status === 'batal'" aria-hidden="true">✕</span>
                {{ NAMA_STATUS[item.status] }}
              </span>
              <div class="aksi">
                <button
                  v-if="item.status === 'ide' || item.status === 'dijadwalkan'"
                  type="button"
                  class="btn thin"
                  data-aksi="terbit"
                  :disabled="mengirim"
                  @click="jalankan(item.id, () => data.ubah(item.id, { status: 'terbit' }))"
                >
                  Tandai terbit
                </button>
                <button
                  type="button"
                  class="btn thin"
                  data-aksi="ubah"
                  :disabled="mengirim"
                  @click="ubah(item)"
                >
                  Ubah
                </button>
                <button
                  type="button"
                  class="btn bahaya"
                  data-aksi="hapus"
                  :disabled="mengirim"
                  @click="mintaHapus(item)"
                >
                  Hapus
                </button>
              </div>
              <p v-if="galat?.di === item.id" role="alert">{{ galat.pesan }}</p>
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

    <section v-if="belumBerjadwal.length" aria-labelledby="judul-lepas">
      <h2 id="judul-lepas">Potongan lepas · belum berjadwal</h2>
      <ul class="baris-episode">
        <li v-for="item in belumBerjadwal" :key="item.id">
          <div class="nama">
            <RouterLink
              v-if="adaEpisode"
              class="judul"
              data-aksi="belum-berjadwal"
              :to="halamanEpisode(item)"
            >
              {{ item.judul }}
            </RouterLink>
            <span v-else class="judul">{{ item.judul }}</span>
            <span class="redup">{{ NAMA_STATUS[item.status] }}, belum ada tanggal</span>
          </div>
          <div class="aksi">
            <button
              v-if="item.status === 'ide' || item.status === 'dijadwalkan'"
              type="button"
              class="btn thin"
              data-aksi="terbit"
              :disabled="mengirim"
              @click="jalankan(item.id, () => data.ubah(item.id, { status: 'terbit' }))"
            >
              Tandai terbit
            </button>
            <button
              type="button"
              class="btn thin"
              data-aksi="ubah"
              :disabled="mengirim"
              @click="ubah(item)"
            >
              Ubah
            </button>
            <button
              type="button"
              class="btn thin"
              data-aksi="beri-tanggal"
              :disabled="mengirim"
              @click="ubah(item, true)"
            >
              Beri tanggal
            </button>
            <button
              type="button"
              class="btn bahaya"
              data-aksi="hapus-lepas"
              :disabled="mengirim"
              @click="mintaHapus(item)"
            >
              Hapus
            </button>
          </div>
          <p v-if="galat?.di === item.id" role="alert">{{ galat.pesan }}</p>
        </li>
      </ul>
    </section>

    <DialogEpisode
      v-if="dialog?.jenis === 'baru'"
      :tanggal="dialog.tanggal"
      :hari-ini="hariIni"
      @tutup="tutupDialog"
    />
    <DialogEpisode
      v-else-if="dialog?.jenis === 'ubah'"
      :key="dialog.item.id"
      :item="dialog.item"
      :beri-tanggal="dialog.beriTanggal"
      :hari-ini="hariIni"
      @tutup="tutupDialog"
    />
    <DialogHapus
      v-else-if="dialog?.jenis === 'hapus'"
      :judul="dialog.item.judul"
      :galat="galat?.di === 'hapus' ? galat.pesan : ''"
      :mengirim="mengirim"
      @batal="tutupDialog"
      @hapus="hapus(dialog.item.id)"
    />
  </main>
</template>

<style scoped>
@media (min-width: 1101px) {
  main {
    padding: 40px 56px;
  }
}
section {
  margin-top: 2rem;
}
main > section:first-child {
  margin-top: 0;
}
h2 {
  font-size: 19px;
}
.redup {
  color: var(--mut);
}
.baris-episode {
  list-style: none;
  padding: 0;
  margin: 0;
}
.baris-episode li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1rem;
  padding: 14px 0;
  border-top: 1px solid var(--hair);
}
.nama {
  display: flex;
  flex: 1 1 18rem;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  overflow-wrap: anywhere;
}
.judul {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-weight: 800;
  text-decoration: none;
}
.aksi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.baris-episode [role='alert'] {
  width: 100%;
}
</style>
