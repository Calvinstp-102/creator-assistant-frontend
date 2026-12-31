<script setup lang="ts">
import { computed, ref } from 'vue'
import { berubah, useDrafStore } from '../stores/draf'
import BidangBaca from './BidangBaca.vue'
import LayarRekam from './LayarRekam.vue'
import { angkaDiTeks, pakaiSalin } from './teksDraf'

const props = defineProps<{ id: number }>()
const data = useDrafStore()
const entri = computed(() => data.daftar[props.id]!)
const server = computed(() => entri.value.keadaan.isi!.data)
const isi = computed(() => entri.value.kerangka)

const konfirmasi = ref(false)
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
  <section aria-labelledby="judul-kerangka">
    <h3 id="judul-kerangka">Sebelum rekaman: Kerangka</h3>

    <details :open="!server.kerangka">
      <summary>Bahan kerangka dan buat ulang</summary>
      <form data-form="kerangka" @submit.prevent="minta">
        <fieldset :disabled="dibuat">
          <legend>Bentuk episode</legend>
          <label><input v-model="entri.form.ada_tamu" type="radio" :value="true" /> Ada tamu</label>
          <label
            ><input v-model="entri.form.ada_tamu" type="radio" :value="false" /> Tanpa tamu</label
          >
        </fieldset>
        <label
          >Topik (10 sampai 1000 huruf)
          <textarea
            v-model="entri.form.topik"
            name="topik"
            rows="3"
            minlength="10"
            maxlength="1000"
            required
            :readonly="dibuat"
          ></textarea>
        </label>
        <label v-if="entri.form.ada_tamu"
          >Siapa tamunya (boleh kosong)
          <input v-model="entri.form.tamu" name="tamu" maxlength="300" :readonly="dibuat" />
        </label>
        <p><small>Topik dan nama tamu dikirim ke Claude.</small></p>

        <div v-if="konfirmasi">
          <p>
            Kerangka yang ada akan ditimpa, termasuk ubahan yang belum disimpan. Kuota terpotong.
          </p>
          <button type="button" data-aksi="timpa" :disabled="!bolehBuat" @click="timpa">
            Ya, buat ulang
          </button>
          <button type="button" @click="konfirmasi = false">Batal</button>
        </div>
        <button v-else type="submit" :disabled="!bolehBuat">
          {{ server.kerangka ? 'Buat ulang kerangka' : 'Buat kerangka' }}
        </button>
      </form>
    </details>

    <p v-if="memproses" role="status">Sedang menyusun kerangka. Bisa lebih dari satu menit...</p>
    <p v-else-if="data.membuat">Menunggu draf lain selesai dibuat.</p>
    <p v-if="entri.galat.kerangka" role="alert">{{ entri.galat.kerangka }}</p>

    <p v-if="!isi">Belum ada kerangka.</p>
    <form v-else data-form="isi-kerangka" @submit.prevent="simpan">
      <div v-if="entri.bentrok.kerangka" data-uji="bentrok">
        <p role="alert">
          Kerangka di server sudah berubah, sedangkan ubahan Anda belum disimpan. Pilih salah satu
          sebelum menyimpan.
        </p>
        <button
          type="button"
          data-aksi="pakai-lokal"
          :disabled="terkunci"
          @click="data.pakaiLokal(id, 'kerangka')"
        >
          Pertahankan ubahan saya
        </button>
        <button
          type="button"
          data-aksi="pakai-server"
          :disabled="terkunci"
          @click="data.pakaiServer(id, 'kerangka')"
        >
          Pakai versi server (ubahan saya dibuang)
        </button>
      </div>
      <p v-if="angkaLain" class="cek">cek angka ini: {{ angkaLain }}</p>
      <p :id="petunjuk" class="kecil">
        Klik teks untuk mengubah (keyboard: Tab ke teks lalu Enter, Esc untuk selesai).
      </p>
      <BidangBaca
        nama="Pembuka"
        :petunjuk="petunjuk"
        :terbuka="buka === 'pembuka'"
        :berubah="isi.pembuka !== asal?.pembuka"
        @buka="buka = 'pembuka'"
        @tutup="buka = ''"
      >
        <template #baca>{{ isi.pembuka || '(kosong)' }}</template>
        <label
          >Pembuka
          <textarea v-model="isi.pembuka" name="pembuka" rows="5" :readonly="terkunci"></textarea>
        </label>
      </BidangBaca>
      <p v-if="cek(isi.pembuka)" class="cek">cek angka ini: {{ cek(isi.pembuka) }}</p>

      <div v-for="(b, i) in isi.bagian" :key="i" class="bagian">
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
              >– {{ p }}</span
            >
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

      <BidangBaca
        nama="Penutup"
        :petunjuk="petunjuk"
        :terbuka="buka === 'penutup'"
        :berubah="isi.penutup !== asal?.penutup"
        @buka="buka = 'penutup'"
        @tutup="buka = ''"
      >
        <template #baca>{{ isi.penutup || '(kosong)' }}</template>
        <label
          >Penutup
          <textarea v-model="isi.penutup" name="penutup" rows="5" :readonly="terkunci"></textarea>
        </label>
      </BidangBaca>
      <p v-if="cek(isi.penutup)" class="cek">cek angka ini: {{ cek(isi.penutup) }}</p>
      <BidangBaca
        v-if="adaDaftar"
        :nama="namaDaftar"
        :petunjuk="petunjuk"
        :terbuka="buka === 'daftar'"
        :berubah="baris(isi.daftar) !== baris(asal?.daftar)"
        @buka="buka = 'daftar'"
        @tutup="buka = ''"
      >
        <template #baca>
          <span v-for="(p, j) in isi.daftar.filter((p) => p.trim())" :key="j" class="poin"
            >{{ j + 1 }}. {{ p }}</span
          >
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

      <p v-if="berubah(entri, 'kerangka')" role="status">Ada ubahan yang belum disimpan.</p>
      <button
        type="submit"
        :disabled="terkunci || entri.bentrok.kerangka || !berubah(entri, 'kerangka')"
      >
        Simpan ubahan
      </button>
      <button type="button" data-aksi="rekam" @click="rekam = true">Layar rekam</button>
      <button type="button" data-aksi="salin-semua" @click="salin(semua, 'Kerangka')">
        Salin seluruh kerangka
      </button>
      <p v-if="pesan" role="status">{{ pesan }}</p>
    </form>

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
