<script setup lang="ts">
// Dialog Tambah widget: pasang yang bawaan, atau buat sendiri dengan pratinjau.
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import DialogBingkai from '../../../global/components/DialogBingkai.vue'
import { PERIODE, type Periode } from '../../../global/api'
import {
  ANGKA_WIDGET,
  BENTUK_WIDGET,
  JENIS_BAWAAN,
  type AngkaWidget,
  type BentukWidget,
  type JenisBawaan,
  type LebarWidget,
  type WidgetBuatan,
} from '../api'
import { pakaiData } from '../useData'
import {
  BAWAAN,
  LEBAR_BENTUK,
  MAKS_JUDUL,
  MAKS_WIDGET,
  modulnyaAktif,
  NAMA_ANGKA,
  NAMA_BENTUK,
  NAMA_LEBAR,
  pilihanLebar,
  rapikanJudul,
} from '../widget'
import KartuBuatan from './kartu/KartuBuatan.vue'

const emit = defineEmits<{ tutup: [] }>()
const { dipilih, pratinjau, susunan } = pakaiData()

const galeri = JENIS_BAWAAN.filter(modulnyaAktif)
const terpasang = computed(() => new Set(susunan.terlihat.map((w) => w.jenis)))
const kabar = ref('')
const daftar = useTemplateRef<HTMLElement>('daftar')
const tombolTutup = useTemplateRef<HTMLElement>('tombolTutup')

async function pasang(jenis: JenisBawaan) {
  susunan.tambah({ jenis, lebar: BAWAAN[jenis].lebar[0]! })
  kabar.value = `${BAWAAN[jenis].nama} ditambahkan.`
  // Tombol yang baru ditekan hilang, jadi fokus pindah ke tombol berikutnya.
  await nextTick()
  const lanjut = daftar.value?.querySelector<HTMLElement>('button:not(:disabled)')
  ;(lanjut ?? tombolTutup.value)?.focus()
}

const angka = ref<AngkaWidget>('sub_keluar')
const bentuk = ref<BentukWidget>('angka')
const rentang = ref<Periode>(28)
const lebar = ref<LebarWidget>(3)
const judul = ref(NAMA_ANGKA[angka.value])
const galatJudul = ref('')
const isianJudul = useTemplateRef<HTMLInputElement>('isianJudul')

// Judul mengikuti angkanya selama pengguna belum menulis sendiri.
watch(angka, (baru, lama) => {
  if (!judul.value.trim() || judul.value === NAMA_ANGKA[lama]) judul.value = NAMA_ANGKA[baru]
})
watch(bentuk, (baru) => {
  if (!LEBAR_BENTUK[baru].includes(lebar.value)) lebar.value = LEBAR_BENTUK[baru][0]!
})

const rancangan = computed<WidgetBuatan>(() => ({
  jenis: 'buatan',
  lebar: lebar.value,
  judul: rapikanJudul(judul.value),
  angka: angka.value,
  bentuk: bentuk.value,
  rentang: rentang.value,
}))
// useData mengambil rentang yang dibutuhkan pratinjau.
watch(rancangan, (isi) => (pratinjau.value = isi), { immediate: true })
onBeforeUnmount(() => (pratinjau.value = null))

function buat() {
  galatJudul.value = rancangan.value.judul ? '' : 'Isi judul widget dulu.'
  if (galatJudul.value) return isianJudul.value?.focus()
  susunan.tambah(rancangan.value)
  emit('tutup')
}
</script>

<template>
  <DialogBingkai judul="Tambah widget" lapang @tutup="emit('tutup')">
    <div class="pembuka">
      <p>Pilih yang sudah ada, atau buat sendiri.</p>
      <button
        ref="tombolTutup"
        type="button"
        class="btn"
        data-fokus
        data-aksi="tutup-tambah"
        @click="emit('tutup')"
      >
        Tutup
      </button>
    </div>
    <p v-if="susunan.penuh" role="note">
      Sudah {{ MAKS_WIDGET }} widget, batas paling banyak. Hapus satu dulu untuk menambah.
    </p>
    <p class="sr" aria-live="polite">{{ kabar }}</p>
    <div class="dua">
      <section aria-labelledby="judul-bawaan">
        <h3 id="judul-bawaan">Widget bawaan</h3>
        <ul ref="daftar">
          <li v-for="jenis in galeri" :key="jenis">
            <span>
              <b>{{ BAWAAN[jenis].nama }}</b>
              <span class="redup">{{ BAWAAN[jenis].isi }}</span>
            </span>
            <span v-if="terpasang.has(jenis)" class="redup">✓ Terpasang</span>
            <button
              v-else
              type="button"
              class="btn go"
              :data-tambah="jenis"
              :aria-label="`Tambah ${BAWAAN[jenis].nama}`"
              :disabled="susunan.penuh"
              @click="pasang(jenis)"
            >
              + Tambah
            </button>
          </li>
        </ul>
      </section>

      <section aria-labelledby="judul-buat">
        <h3 id="judul-buat">Buat widget sendiri</h3>
        <form novalidate @submit.prevent="buat">
          <div class="bidang">
            <label for="widget-judul">Judul widget</label>
            <input
              id="widget-judul"
              ref="isianJudul"
              v-model="judul"
              :maxlength="MAKS_JUDUL"
              autocomplete="off"
              :aria-invalid="!!galatJudul"
              :aria-describedby="galatJudul ? 'widget-judul-galat' : undefined"
            />
            <p v-if="galatJudul" id="widget-judul-galat" role="alert">{{ galatJudul }}</p>
          </div>
          <div class="bidang">
            <label for="widget-angka">Angka</label>
            <select id="widget-angka" v-model="angka">
              <option v-for="a in ANGKA_WIDGET" :key="a" :value="a">{{ NAMA_ANGKA[a] }}</option>
            </select>
          </div>
          <div class="bidang">
            <label for="widget-bentuk">Bentuk</label>
            <select id="widget-bentuk" v-model="bentuk">
              <option v-for="b in BENTUK_WIDGET" :key="b" :value="b">{{ NAMA_BENTUK[b] }}</option>
            </select>
          </div>
          <div class="bidang">
            <label for="widget-rentang">Rentang</label>
            <select id="widget-rentang" v-model="rentang">
              <option v-for="p in PERIODE" :key="p" :value="p">{{ p }} hari</option>
            </select>
          </div>
          <div class="bidang">
            <label for="widget-ukuran">Ukuran</label>
            <select id="widget-ukuran" v-model="lebar">
              <option v-for="l in pilihanLebar(bentuk)" :key="l" :value="l">
                {{ NAMA_LEBAR[l] }}
              </option>
            </select>
          </div>
          <div class="pratinjau" data-bagian="pratinjau">
            <p class="redup">Pratinjau</p>
            <KartuBuatan v-if="dipilih" :widget="rancangan" />
            <p v-else>Pratinjau muncul sesudah kanal tersambung.</p>
          </div>
          <p class="redup">
            Hanya angka asli dari kanalmu. Tidak ada persen, rata-rata, atau selisih.
          </p>
          <div class="tombol-baris">
            <button type="submit" class="btn" data-aksi="buat-widget" :disabled="susunan.penuh">
              Tambahkan widget
            </button>
            <button type="button" class="btn thin" @click="emit('tutup')">Batal</button>
          </div>
        </form>
      </section>
    </div>
  </DialogBingkai>
</template>

<style scoped>
h3,
p {
  margin: 0;
}
.redup {
  color: var(--mut);
}
.pembuka {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 1rem;
}
.dua {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 32px;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 64px;
  padding: 8px 0;
  border-bottom: 1px solid var(--hair);
}
li b {
  display: block;
}
li > :last-child {
  flex: none;
}
form {
  margin-top: 12px;
}
.pratinjau {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 0.8rem;
  padding: 14px;
  border: 2px dashed var(--mut);
  border-radius: var(--sudut);
}
@media (max-width: 700px) {
  .dua {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
