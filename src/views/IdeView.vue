<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat, type Ide } from '../api/klien'
import DialogBingkai from '../components/DialogBingkai.vue'
import DialogHapus from '../components/DialogHapus.vue'
import KotakKeadaan from '../components/KotakKeadaan.vue'
import NavHalaman from '../components/NavHalaman.vue'
import { angka, NAMA_STATUS_IDE, waktuZona } from '../format'
import { useAkunStore } from '../stores/akun'
import { useChatStore } from '../stores/chat'
import { useIdeStore } from '../stores/ide'

/** Batas panjang pertanyaan menurut kontrak. */
const MAKS_PERTANYAAN = 1000

const data = useIdeStore()
const akun = useAkunStore()
const chat = useChatStore()
const router = useRouter()

const form = ref({ judul: '', catatan: '' })
/** null berarti form dipakai untuk menambah. */
const diubah = ref<number | null>(null)
const akanDihapus = ref<Ide>()
/** Ide yang sedang akan dijadikan episode. */
const dijadikan = ref<Ide>()
const jadwal = ref('')
const mengirim = ref(false)
const galat = ref('')
const berhasilJadi = ref(false)
const tab = ref<'aktif' | 'arsip'>('aktif')

const isianJudul = useTemplateRef<HTMLInputElement>('isianJudul')

const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu, false)

const items = computed(() => data.daftar.isi?.data.items ?? [])
const aktif = computed(() => items.value.filter((i) => i.status === 'aktif'))
/** Arsip memuat juga ide yang sudah jadi episode. */
const arsip = computed(() => items.value.filter((i) => i.status !== 'aktif'))
const tampil = computed(() => (tab.value === 'aktif' ? aktif.value : arsip.value))
// API tidak menyaring per status: jumlah per tab hanya pasti bila daftar muat satu halaman.
const banyakHalaman = computed(() => (data.daftar.isi?.data.total_halaman ?? 0) > 1)
const jumlah = (daftar: Ide[]) => (banyakHalaman.value ? '' : ` (${angka(daftar.length)})`)

function batal() {
  diubah.value = null
  form.value = { judul: '', catatan: '' }
}

function ubah(ide: Ide) {
  diubah.value = ide.id
  form.value = { judul: ide.judul, catatan: ide.catatan ?? '' }
  isianJudul.value?.focus()
}

/** true bila berhasil. Permintaan kedua selagi menunggu diabaikan. */
async function jalankan(aksi: () => Promise<void>): Promise<boolean> {
  if (mengirim.value) return false
  mengirim.value = true
  galat.value = ''
  berhasilJadi.value = false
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
  const isi = { judul: form.value.judul, catatan: form.value.catatan || null }
  const id = diubah.value
  if (!(await jalankan(() => (id === null ? data.buat(isi) : data.ubah(id, isi))))) return
  if (id === null) tab.value = 'aktif'
  batal()
}

function mintaHapus(ide: Ide) {
  galat.value = ''
  akanDihapus.value = ide
}

async function hapus() {
  const id = akanDihapus.value?.id
  if (id === undefined || !(await jalankan(() => data.hapus(id)))) return
  akanDihapus.value = undefined
  if (diubah.value === id) batal()
}

function mulaiJadikan(ide: Ide) {
  galat.value = ''
  jadwal.value = ''
  dijadikan.value = ide
}

async function jadikan() {
  const id = dijadikan.value?.id
  if (id === undefined) return
  if (!(await jalankan(() => data.jadikanEpisode(id, jadwal.value || null)))) return
  dijadikan.value = undefined
  berhasilJadi.value = true
}

function bahas(ide: Ide) {
  const catatan = ide.catatan ? ` Catatan: ${ide.catatan}` : ''
  chat.titipkan(
    `Bantu saya mengembangkan ide video "${ide.judul}".${catatan}`.slice(0, MAKS_PERTANYAAN),
  )
  void router.push('/chat')
}

onMounted(() => data.keHalaman(1))
</script>

<template>
  <main class="ide">
    <div class="kiri">
      <div>
        <h1>Ide</h1>
        <p class="redup">Simpan dulu, rapikan nanti.</p>
      </div>
      <form class="catat" @submit.prevent="simpan">
        <h2 v-if="diubah !== null">Ubah ide</h2>
        <div class="bidang">
          <label for="ide-judul">Judul ide</label>
          <input
            id="ide-judul"
            ref="isianJudul"
            v-model="form.judul"
            name="judul"
            maxlength="200"
            required
            placeholder="Ide apa yang lewat di kepala?"
            aria-describedby="batas-judul"
          />
          <small id="batas-judul">Maksimal 200 huruf</small>
        </div>
        <div class="bidang">
          <label for="ide-catatan">Catatan</label>
          <textarea
            id="ide-catatan"
            v-model="form.catatan"
            name="catatan"
            maxlength="2000"
            rows="5"
            aria-describedby="batas-catatan"
          ></textarea>
          <small id="batas-catatan">Maksimal 2.000 huruf</small>
        </div>
        <button type="submit" class="btn solid" :disabled="mengirim">Simpan ide</button>
        <button
          v-if="diubah !== null"
          type="button"
          class="btn thin"
          data-aksi="batal-ubah"
          @click="batal"
        >
          Batal
        </button>
      </form>
    </div>

    <section aria-label="Bank ide" :aria-busy="data.daftar.memuat">
      <p v-if="galat && !akanDihapus && !dijadikan" role="alert">{{ galat }}</p>
      <p v-if="berhasilJadi" role="status">
        Episode dibuat. <RouterLink to="/kalender">Buka Jadwal</RouterLink>
      </p>
      <p v-if="data.daftar.memuat" role="status">Memuat ide...</p>
      <KotakKeadaan v-if="data.daftar.galat" nada="gagal" judul="Ide gagal dimuat">
        <p role="alert">{{ data.daftar.galat }}</p>
        <template #aksi>
          <button type="button" class="btn" data-aksi="ulang" @click="data.muat">Coba lagi</button>
        </template>
      </KotakKeadaan>

      <template v-if="data.daftar.isi">
        <KotakKeadaan v-if="data.daftar.isi.meta.kecukupan === 'kosong'" judul="Bank ide kosong">
          <p>Simpan satu yang lewat di kepala.</p>
        </KotakKeadaan>
        <template v-else>
          <div class="seg" role="group" aria-label="Saring ide">
            <button
              type="button"
              data-aksi="tab-aktif"
              :aria-pressed="tab === 'aktif'"
              @click="tab = 'aktif'"
            >
              Aktif{{ jumlah(aktif) }}
            </button>
            <button
              type="button"
              data-aksi="tab-arsip"
              :aria-pressed="tab === 'arsip'"
              @click="tab = 'arsip'"
            >
              Arsip{{ jumlah(arsip) }}
            </button>
          </div>
          <p v-if="banyakHalaman" class="redup">
            Saringan berlaku per halaman; ide aktif ada di halaman-halaman awal.
          </p>
          <p v-if="data.daftar.isi.data.total === 1" class="redup">Baru satu ide tersimpan.</p>
          <p v-if="!tampil.length" class="redup">
            {{ tab === 'aktif' ? 'Tidak ada ide aktif' : 'Arsip kosong'
            }}{{ banyakHalaman ? ' di halaman ini.' : '.' }}
          </p>

          <ul>
            <li
              v-for="ide in tampil"
              :key="ide.id"
              :class="{ diarsip: ide.status !== 'aktif' }"
              :data-ide="ide.id"
            >
              <h3 :class="{ wide: ide.status === 'aktif' }">
                <span v-if="ide.status !== 'aktif'" class="tag soft">
                  {{ ide.status === 'arsip' ? 'Di arsip' : NAMA_STATUS_IDE[ide.status] }}
                </span>
                {{ ide.judul }}
              </h3>
              <p v-if="ide.catatan" class="catatan">{{ ide.catatan }}</p>
              <p class="redup kecil">Terakhir disentuh {{ waktu(ide.disentuh_pada) }}.</p>
              <div class="tombol-baris">
                <template v-if="ide.status === 'aktif'">
                  <button
                    type="button"
                    class="btn go"
                    data-aksi="jadikan"
                    :disabled="mengirim"
                    @click="mulaiJadikan(ide)"
                  >
                    Jadikan episode
                  </button>
                </template>
                <button
                  v-else-if="ide.status === 'arsip'"
                  type="button"
                  class="btn thin"
                  data-aksi="aktifkan"
                  :disabled="mengirim"
                  @click="jalankan(() => data.ubah(ide.id, { status: 'aktif' }))"
                >
                  Aktifkan lagi
                </button>
                <button
                  type="button"
                  class="btn"
                  :class="{ thin: ide.status !== 'aktif' }"
                  data-aksi="bahas"
                  @click="bahas(ide)"
                >
                  Bahas di Tanya
                </button>
                <button
                  type="button"
                  class="btn thin"
                  data-aksi="ubah"
                  :disabled="mengirim"
                  @click="ubah(ide)"
                >
                  Ubah
                </button>
                <button
                  v-if="ide.status === 'aktif'"
                  type="button"
                  class="btn thin"
                  data-aksi="arsip"
                  :disabled="mengirim"
                  @click="jalankan(() => data.ubah(ide.id, { status: 'arsip' }))"
                >
                  Arsipkan
                </button>
                <button
                  type="button"
                  class="btn bahaya"
                  data-aksi="hapus"
                  :disabled="mengirim"
                  @click="mintaHapus(ide)"
                >
                  Hapus
                </button>
              </div>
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

    <DialogHapus
      v-if="akanDihapus"
      :judul="akanDihapus.judul"
      kepala="Hapus ide?"
      tombol="Hapus ide"
      :galat="galat"
      :mengirim="mengirim"
      @batal="akanDihapus = undefined"
      @hapus="hapus"
    >
      "{{ akanDihapus.judul }}" akan dihapus. Tidak bisa dibatalkan.
    </DialogHapus>
    <DialogBingkai
      v-else-if="dijadikan"
      judul="Jadikan episode"
      @tutup="mengirim || (dijadikan = undefined)"
    >
      <form @submit.prevent="jadikan">
        <p>{{ dijadikan.judul }}</p>
        <label class="bidang">
          Tanggal (opsional)
          <input v-model="jadwal" name="jadwal" type="date" data-fokus />
        </label>
        <p v-if="galat" role="alert">{{ galat }}</p>
        <div class="aksi-dialog">
          <button
            type="button"
            class="btn thin"
            :disabled="mengirim"
            @click="dijadikan = undefined"
          >
            Batal
          </button>
          <button type="submit" class="btn go" :disabled="mengirim">Jadikan episode</button>
        </div>
      </form>
    </DialogBingkai>
  </main>
</template>

<style scoped>
.ide {
  display: flex;
  align-items: flex-start;
  gap: 56px;
  padding: 40px 56px;
}
.kiri {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 340px;
  flex: none;
}
section {
  flex: 1;
  min-width: 0;
}
h1 {
  font-size: clamp(28px, 3.6vw, 46px);
  margin: 0;
}
.redup {
  color: var(--mut);
}
.catat {
  padding: 20px;
  background: var(--paper);
  border-top: 10px solid var(--lime);
}
.catat h2 {
  margin-top: 0;
}
.catat small {
  font-weight: 400;
}
.catat .btn {
  width: 100%;
  margin-top: 4px;
}
.btn.solid:not(:disabled) {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--bg);
}
.seg {
  display: inline-flex;
  flex-wrap: wrap;
  border: 2px solid var(--ink);
  border-radius: 2px;
  margin-bottom: 16px;
}
.seg button {
  border: 0;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
li {
  padding: 18px 0;
  border-top: 2px solid var(--ink);
  overflow-wrap: anywhere;
}
li.diarsip {
  border-top: 2px dashed var(--mut);
}
li h3 {
  margin: 0;
  font-size: 22px;
}
li.diarsip h3 {
  font-size: 1rem;
}
.catatan {
  white-space: pre-wrap;
  color: var(--mut);
}
@media (max-width: 900px) {
  .ide {
    flex-direction: column;
    align-items: stretch;
    gap: 24px;
    padding: 24px 18px;
  }
  .kiri {
    width: auto;
  }
}
</style>
