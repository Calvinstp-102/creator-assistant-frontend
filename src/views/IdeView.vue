<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat, type Ide } from '../api/klien'
import NavHalaman from '../components/NavHalaman.vue'
import { NAMA_STATUS_IDE, waktuZona } from '../format'
import { useAkunStore } from '../stores/akun'
import { useChatStore } from '../stores/chat'
import { useIdeStore } from '../stores/ide'

/** Batas panjang pertanyaan chat menurut kontrak. */
const MAKS_PERTANYAAN = 1000

const data = useIdeStore()
const akun = useAkunStore()
const chat = useChatStore()
const router = useRouter()

const form = ref({ judul: '', catatan: '' })
/** null berarti form dipakai untuk menambah. */
const diubah = ref<number | null>(null)
const konfirmasi = ref<number>()
/** Ide yang sedang akan dijadikan episode. */
const dijadikan = ref<number>()
const jadwal = ref('')
const mengirim = ref(false)
const galat = ref('')
const berhasilJadi = ref(false)

const isianJudul = useTemplateRef<HTMLInputElement>('isianJudul')

const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu, false)

function batal() {
  diubah.value = null
  form.value = { judul: '', catatan: '' }
}

function ubah(ide: Ide) {
  diubah.value = ide.id
  konfirmasi.value = undefined
  dijadikan.value = undefined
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
  if (await jalankan(() => (id === null ? data.buat(isi) : data.ubah(id, isi)))) batal()
}

async function hapus(id: number) {
  if (!(await jalankan(() => data.hapus(id)))) return
  konfirmasi.value = undefined
  if (diubah.value === id) batal()
}

function mulaiJadikan(id: number) {
  dijadikan.value = id
  konfirmasi.value = undefined
  jadwal.value = ''
}

async function jadikan(id: number) {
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
  <main>
    <div class="kepala">
      <div>
        <h1>Ide</h1>
        <p>Simpan ide, lalu jadikan episode saat sudah siap dijadwalkan.</p>
      </div>
    </div>
    <p v-if="galat" role="alert">{{ galat }}</p>
    <p v-if="berhasilJadi" role="status">
      Episode dibuat. <RouterLink to="/kalender">Buka kalender</RouterLink>
    </p>

    <div class="kolom">
      <form class="lembar" @submit.prevent="simpan">
        <h2>{{ diubah === null ? 'Tambah ide' : 'Ubah ide' }}</h2>
        <label
          >Judul <input ref="isianJudul" v-model="form.judul" name="judul" maxlength="200" required
        /></label>
        <label
          >Catatan
          <textarea v-model="form.catatan" name="catatan" maxlength="2000" rows="3"></textarea>
        </label>
        <button type="submit" :disabled="mengirim">Simpan</button>
        <button v-if="diubah !== null" type="button" data-aksi="batal-ubah" @click="batal">
          Batal
        </button>
      </form>

      <section aria-labelledby="judul-daftar" :aria-busy="data.daftar.memuat">
        <h2 id="judul-daftar">Bank ide</h2>
        <p v-if="data.daftar.memuat" role="status">Memuat ide...</p>
        <template v-if="data.daftar.galat">
          <p role="alert">{{ data.daftar.galat }}</p>
          <button type="button" data-aksi="ulang" @click="data.muat">Coba lagi</button>
        </template>

        <template v-if="data.daftar.isi">
          <p v-if="data.daftar.isi.meta.kecukupan === 'kosong'">Belum ada ide.</p>
          <template v-else>
            <ul class="daftar-kartu">
              <li
                v-for="ide in data.daftar.isi.data.items"
                :key="ide.id"
                class="kartu"
                :data-ide="ide.id"
              >
                <h3>{{ ide.judul }}</h3>
                <p v-if="ide.catatan" class="catatan">{{ ide.catatan }}</p>
                <p>
                  <small
                    >{{ NAMA_STATUS_IDE[ide.status] }}. Terakhir disentuh
                    {{ waktu(ide.disentuh_pada) }}.</small
                  >
                </p>

                <div v-if="konfirmasi === ide.id" class="konfirmasi">
                  <p>Hapus "{{ ide.judul }}"? Tidak bisa dibatalkan.</p>
                  <button
                    type="button"
                    class="bahaya"
                    data-aksi="ya"
                    :disabled="mengirim"
                    @click="hapus(ide.id)"
                  >
                    Ya, hapus
                  </button>
                  <button type="button" :disabled="mengirim" @click="konfirmasi = undefined">
                    Batal
                  </button>
                </div>
                <form v-else-if="dijadikan === ide.id" @submit.prevent="jadikan(ide.id)">
                  <label
                    >Jadwal (boleh kosong) <input v-model="jadwal" name="jadwal" type="date"
                  /></label>
                  <button type="submit" :disabled="mengirim">Buat episode</button>
                  <button type="button" :disabled="mengirim" @click="dijadikan = undefined">
                    Batal
                  </button>
                </form>
                <div v-else class="tombol-baris">
                  <button
                    v-if="ide.status === 'aktif'"
                    type="button"
                    data-aksi="jadikan"
                    :disabled="mengirim"
                    @click="mulaiJadikan(ide.id)"
                  >
                    Jadikan episode
                  </button>
                  <button type="button" data-aksi="bahas" @click="bahas(ide)">Bahas di Chat</button>
                  <button type="button" data-aksi="ubah" :disabled="mengirim" @click="ubah(ide)">
                    Ubah
                  </button>
                  <button
                    v-if="ide.status === 'aktif'"
                    type="button"
                    data-aksi="arsip"
                    :disabled="mengirim"
                    @click="jalankan(() => data.ubah(ide.id, { status: 'arsip' }))"
                  >
                    Arsipkan
                  </button>
                  <button
                    v-else-if="ide.status === 'arsip'"
                    type="button"
                    data-aksi="aktifkan"
                    :disabled="mengirim"
                    @click="jalankan(() => data.ubah(ide.id, { status: 'aktif' }))"
                  >
                    Aktifkan lagi
                  </button>
                  <button
                    type="button"
                    data-aksi="hapus"
                    :disabled="mengirim"
                    @click="konfirmasi = ide.id"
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
    </div>
  </main>
</template>

<style scoped>
main {
  max-width: 70rem;
}
.kolom {
  display: grid;
  grid-template-columns: minmax(0, 22rem) minmax(0, 1fr);
  gap: 1.25rem;
  align-items: start;
}
section h2 {
  margin-top: 0;
}
li h3 {
  margin: 0;
}
.catatan {
  white-space: pre-wrap;
}
.kartu button[type='submit'] {
  margin-right: 0.5rem;
}
@media (max-width: 800px) {
  .kolom {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
