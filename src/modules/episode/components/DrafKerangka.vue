<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { berubah, useDrafStore } from '../stores/draf'
import BidangBaca from './BidangBaca.vue'
import DialogBingkai from '../../../global/components/DialogBingkai.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import LayarRekam from './LayarRekam.vue'
import TeksTandai from './TeksTandai.vue'
import { angkaDiTeks, pakaiSalin } from './teksDraf'

/** aktif: tabnya sedang tampil. */
const props = defineProps<{ id: string; aktif: boolean }>()
const data = useDrafStore()
const entri = computed(() => data.daftar[props.id]!)
const server = computed(() => entri.value.keadaan.isi!.data)
const isi = computed(() => entri.value.kerangka)

const konfirmasi = ref(false)
// Dialog di tab tersembunyi akan mengunci halaman, jadi ditutup saat tab ditinggalkan.
watch(
  () => props.aktif,
  () => (konfirmasi.value = false),
)
/** Bidang yang sedang jadi isian; satu saja. */
const buka = ref('')
const petunjuk = computed(() => `petunjuk-kerangka-${props.id}`)
const asal = computed(() => server.value.kerangka?.isi)
const baris = (d: string[] = []) =>
  d
    .map((t) => t.trim())
    .filter(Boolean)
    .join('\n')
const bagianBerubah = (i: number) => {
  const a = asal.value?.bagian[i]
  const b = isi.value?.bagian[i]
  return !!b && (b.judul !== a?.judul || baris(b.poin) !== baris(a?.poin))
}

async function simpan() {
  await data.simpan(props.id, 'kerangka')
  if (!entri.value?.galat.kerangka) buka.value = ''
}
const rekam = ref(false)
const { pesan, salin } = pakaiSalin()

const memproses = computed(() => data.membuat?.id === props.id && data.membuat.jenis === 'kerangka')
/** Selama draf episode ini dibuat, semua isiannya dikunci. */
const dibuat = computed(() => data.membuat?.id === props.id)
const terkunci = computed(
  () => dibuat.value || (data.menyimpan?.id === props.id && data.menyimpan.jenis === 'kerangka'),
)
const bolehBuat = computed(
  () => !data.membuat && data.menyimpan?.id !== props.id && server.value.tersedia,
)
const namaDaftar = computed(() =>
  server.value.kerangka?.bahan.ada_tamu ? 'Pertanyaan untuk tamu' : 'Poin bahasan',
)

/** Tanpa tamu, daftar boleh kosong. Dinilai dari versi server agar isian tidak hilang saat diketik. */
const adaDaftar = computed(
  () => !!server.value.kerangka?.bahan.ada_tamu || !!server.value.kerangka?.isi.daftar.length,
)
const angka = computed(() => server.value.kerangka?.angka_dicek ?? [])
const cek = (teks: string) => angkaDiTeks(teks, angka.value).join(', ')
const semua = computed(() => {
  const k = isi.value
  if (!k) return ''
  const daftar = k.daftar.filter((p) => p.trim()).map((p, i) => `${i + 1}. ${p}`)
  return [
    `Pembuka\n${k.pembuka}`,
    ...k.bagian.map((b) =>
      [b.judul, ...b.poin.filter((p) => p.trim()).map((p) => `- ${p}`)].join('\n'),
    ),
    `Penutup\n${k.penutup}`,
    ...(daftar.length ? [[namaDaftar.value, ...daftar].join('\n')] : []),
  ].join('\n\n')
})
/** Angka yang penulisannya tidak ditemukan di teks tetap disebut. */
const angkaLain = computed(() => {
  const ada = angkaDiTeks(semua.value, angka.value)
  return angka.value.filter((a) => !ada.includes(a)).join(', ')
})

function minta() {
  if (!bolehBuat.value) return
  if (server.value.kerangka) konfirmasi.value = true
  else void data.buat(props.id, 'kerangka')
}

function timpa() {
  konfirmasi.value = false
  void data.buat(props.id, 'kerangka')
}
</script>

<template>
  <section class="draf-kerangka" aria-labelledby="judul-kerangka">
    <h2 id="judul-kerangka" class="sr">Kerangka</h2>

    <aside>
      <h3 class="wide">Bahan</h3>
      <form data-form="kerangka" @submit.prevent="minta">
        <fieldset class="bentuk" :disabled="dibuat">
          <legend class="sr">Bentuk episode</legend>
          <div class="seg">
            <label>
              <input v-model="entri.form.ada_tamu" type="radio" :value="true" /> Ada tamu
            </label>
            <label>
              <input v-model="entri.form.ada_tamu" type="radio" :value="false" /> Tanpa tamu
            </label>
          </div>
        </fieldset>
        <label class="bidang">
          Topik
          <textarea
            v-model="entri.form.topik"
            name="topik"
            rows="5"
            minlength="10"
            maxlength="1000"
            required
            :readonly="dibuat"
          ></textarea>
          <small>{{ entri.form.topik.length }} dari 1.000 huruf (minimal 10)</small>
        </label>
        <label v-if="entri.form.ada_tamu" class="bidang">
          Nama tamu (boleh kosong)
          <input v-model="entri.form.tamu" name="tamu" maxlength="300" :readonly="dibuat" />
        </label>
        <button type="submit" class="btn" :class="{ go: !server.kerangka }" :disabled="!bolehBuat">
          {{ server.kerangka ? 'Buat ulang kerangka' : 'Buat kerangka' }}
        </button>
        <p class="kecil">
          Topik dan nama tamu dikirim ke Claude. Membuat draf memotong kuota dan bisa lebih dari
          satu menit.
        </p>
      </form>
      <DialogBingkai v-if="konfirmasi" judul="Buat ulang kerangka?" @tutup="konfirmasi = false">
        <p>Kerangka yang ada akan ditimpa, termasuk ubahan yang belum disimpan. Kuota terpotong.</p>
        <div class="aksi-dialog">
          <button type="button" class="btn thin" data-fokus @click="konfirmasi = false">
            Batal
          </button>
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
    </aside>

    <div class="hasil">
      <KotakKeadaan v-if="memproses" nada="proses" judul="Kerangka sedang dibuat">
        <p role="status">
          Sedang menyusun kerangka. Bisa lebih dari satu menit. Jangan tutup halaman ini.
        </p>
      </KotakKeadaan>
      <p v-else-if="data.membuat">Menunggu draf lain selesai dibuat.</p>
      <p v-if="entri.galat.kerangka" role="alert">{{ entri.galat.kerangka }}</p>

      <KotakKeadaan v-if="!isi" judul="Belum ada kerangka.">
        <p>Pilih ada atau tanpa tamu, tulis topik 10 sampai 1.000 huruf, dan nama tamu bila ada.</p>
      </KotakKeadaan>
      <form v-else data-form="isi-kerangka" @submit.prevent="simpan">
        <div v-if="entri.bentrok.kerangka" class="bentrok" data-uji="bentrok">
          <p role="alert">
            Kerangka di server sudah berubah, sedangkan ubahan Anda belum disimpan. Pilih salah satu
            sebelum menyimpan.
          </p>
          <div class="baris">
            <button
              type="button"
              class="btn thin"
              data-aksi="pakai-server"
              :disabled="terkunci"
              @click="data.pakaiServer(id, 'kerangka')"
            >
              Pakai versi server (ubahan saya dibuang)
            </button>
            <button
              type="button"
              class="btn go"
              data-aksi="pakai-lokal"
              :disabled="terkunci"
              @click="data.pakaiLokal(id, 'kerangka')"
            >
              Pertahankan ubahan saya
            </button>
          </div>
        </div>

        <div v-if="berubah(entri, 'kerangka')" class="belum">
          <p role="status">Ada ubahan yang belum disimpan.</p>
          <button
            type="submit"
            class="btn simpan"
            :disabled="terkunci || entri.bentrok.kerangka || !berubah(entri, 'kerangka')"
          >
            Simpan ubahan
          </button>
        </div>

        <div class="baris">
          <button
            type="button"
            class="btn"
            data-aksi="salin-semua"
            @click="salin(semua, 'Kerangka')"
          >
            Salin seluruh kerangka
          </button>
          <button type="button" class="btn gelap" data-aksi="rekam" @click="rekam = true">
            Layar rekam
          </button>
          <span :id="petunjuk" class="kecil">
            Klik teks mana pun untuk mengubah (keyboard: Tab ke teks lalu Enter, Esc untuk selesai).
          </span>
        </div>
        <p v-if="pesan" role="status">{{ pesan }}</p>
        <p v-if="angkaLain" class="cek">cek angka ini: {{ angkaLain }}</p>

        <div class="bagian">
          <span class="tag ink" aria-hidden="true">Pembuka</span>
          <div>
            <BidangBaca
              nama="Pembuka"
              :petunjuk="petunjuk"
              :terbuka="buka === 'pembuka'"
              :berubah="isi.pembuka !== asal?.pembuka"
              @buka="buka = 'pembuka'"
              @tutup="buka = ''"
            >
              <template #baca>
                <TeksTandai :teks="isi.pembuka || '(kosong)'" :angka="angka" />
              </template>
              <label
                >Pembuka
                <textarea
                  v-model="isi.pembuka"
                  name="pembuka"
                  rows="5"
                  :readonly="terkunci"
                ></textarea>
              </label>
            </BidangBaca>
            <p v-if="cek(isi.pembuka)" class="cek">cek angka ini: {{ cek(isi.pembuka) }}</p>
          </div>
        </div>

        <div v-for="(b, i) in isi.bagian" :key="i" class="bagian">
          <span class="tag ink" aria-hidden="true">Bagian {{ i + 1 }}</span>
          <div>
            <BidangBaca
              :nama="`Bagian ${i + 1}`"
              :petunjuk="petunjuk"
              :terbuka="buka === `bagian-${i}`"
              :berubah="bagianBerubah(i)"
              @buka="buka = `bagian-${i}`"
              @tutup="buka = ''"
            >
              <template #baca>
                <span class="judul-bagian">{{ b.judul || '(tanpa judul)' }}</span>
                <span v-for="(p, j) in b.poin.filter((p) => p.trim())" :key="j" class="poin"
                  >– <TeksTandai :teks="p" :angka="angka"
                /></span>
              </template>
              <label
                >Judul bagian {{ i + 1 }}
                <input v-model="b.judul" :readonly="terkunci" />
              </label>
              <label
                >Poin bagian {{ i + 1 }} (satu per baris)
                <textarea
                  :value="b.poin.join('\n')"
                  rows="4"
                  :readonly="terkunci"
                  @input="b.poin = ($event.target as HTMLTextAreaElement).value.split('\n')"
                ></textarea>
              </label>
            </BidangBaca>
            <p v-if="cek([b.judul, ...b.poin].join('\n'))" class="cek">
              cek angka ini: {{ cek([b.judul, ...b.poin].join('\n')) }}
            </p>
          </div>
        </div>

        <div class="bagian">
          <span class="tag ink" aria-hidden="true">Penutup</span>
          <div>
            <BidangBaca
              nama="Penutup"
              :petunjuk="petunjuk"
              :terbuka="buka === 'penutup'"
              :berubah="isi.penutup !== asal?.penutup"
              @buka="buka = 'penutup'"
              @tutup="buka = ''"
            >
              <template #baca>
                <TeksTandai :teks="isi.penutup || '(kosong)'" :angka="angka" />
              </template>
              <label
                >Penutup
                <textarea
                  v-model="isi.penutup"
                  name="penutup"
                  rows="5"
                  :readonly="terkunci"
                ></textarea>
              </label>
            </BidangBaca>
            <p v-if="cek(isi.penutup)" class="cek">cek angka ini: {{ cek(isi.penutup) }}</p>
          </div>
        </div>

        <div v-if="adaDaftar" class="bagian">
          <span class="tag ink" aria-hidden="true">Tanya</span>
          <div>
            <BidangBaca
              :nama="namaDaftar"
              :petunjuk="petunjuk"
              :terbuka="buka === 'daftar'"
              :berubah="baris(isi.daftar) !== baris(asal?.daftar)"
              @buka="buka = 'daftar'"
              @tutup="buka = ''"
            >
              <template #baca>
                <span v-for="(p, j) in isi.daftar.filter((p) => p.trim())" :key="j" class="poin"
                  >{{ j + 1 }}. <TeksTandai :teks="p" :angka="angka"
                /></span>
                <template v-if="!baris(isi.daftar)">(kosong)</template>
              </template>
              <label
                >{{ namaDaftar }} (satu per baris)
                <textarea
                  :value="isi.daftar.join('\n')"
                  name="daftar"
                  rows="6"
                  :readonly="terkunci"
                  @input="isi.daftar = ($event.target as HTMLTextAreaElement).value.split('\n')"
                ></textarea>
              </label>
            </BidangBaca>
            <p v-if="cek(isi.daftar.join('\n'))" class="cek">
              cek angka ini: {{ cek(isi.daftar.join('\n')) }}
            </p>
          </div>
        </div>
      </form>
    </div>

    <LayarRekam
      v-if="rekam && isi"
      :kerangka="isi"
      :nama-daftar="namaDaftar"
      :angka-dicek="angka"
      @tutup="rekam = false"
    />
  </section>
</template>

<style scoped src="./draf.css"></style>
<style scoped>
.draf-kerangka {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 48px;
  align-items: start;
}
/* Pilihan bersambung; radio aslinya tetap dipakai papan ketik dan pembaca layar. */
.bentuk {
  padding: 0;
  border: 0;
}
.bentuk .seg label {
  position: relative;
  margin: 0;
  padding: 0 14px;
  border-radius: var(--sudut-seg-isi);
  cursor: pointer;
}
.bentuk .seg input {
  position: absolute;
  opacity: 0;
}
.bentuk .seg label:has(:checked) {
  background: var(--ink);
  color: var(--bg);
  font-weight: 600;
}
.bentuk .seg label:has(:focus-visible) {
  outline: 3px solid var(--ink);
  outline-offset: 3px;
}
.bagian {
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  gap: 24px;
  margin-top: 18px;
  padding-top: 18px;
  border-top: 2px solid var(--ink);
}
.bagian > .tag {
  justify-self: start;
  align-self: start;
}
.bagian :deep(.baca) {
  font-size: 19px;
  line-height: 1.6;
}
.bagian :deep(.judul-bagian) {
  font: 800 20px var(--lebar);
}
@container halaman (max-width: 900px) {
  .draf-kerangka {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
  .bagian {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
}
</style>
