<script setup lang="ts">
// Tab Persiapan: daftar tahap di kiri, tenggat dan daftar periksa tahap terpilih di kanan.
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { NAMA_TAHAP_API } from '../../../global/api'
import { api, type Butir, type Tahap, type UbahanTahap } from '../api'
import { NAMA_TAHAP, tanggalData } from '../../../global/format'
import { hariIniDi, selisihHari, tanggalPendek } from '../../../global/jadwal'
import { useAkunStore } from '../../akun/stores/akun'
import { useEpisodeStore } from '../stores/episode'
import { useKalenderStore } from '../../rencana/stores/kalender'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'

const MAKS_BUTIR = 30

const data = useEpisodeStore()
const akun = useAkunStore()
const kalender = useKalenderStore()
const rute = useRoute()

const items = computed(() => data.tahap.isi?.data.items ?? [])
const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))
const bolehSiapkan = computed(
  () =>
    data.item?.status === 'dijadwalkan' &&
    !!data.item.jadwal_pada &&
    data.tahap.isi !== null &&
    !items.value.some((t) => t.tahap !== 'klip' && t.tahap !== 'bagikan'),
)
const terkunci = computed(() => data.sibuk || data.tahap.memuat)

const sesudahTerbit = (t: Tahap) => t.tahap === 'klip' || t.tahap === 'bagikan'
/** Yang dibuka pertama kali: belum selesai; sesudah terbit hanya klip dan bagikan. */
const aktif = computed(
  () =>
    items.value.find(
      (t) => !t.selesai_pada && (data.item?.status !== 'terbit' || sesudahTerbit(t)),
    ) ?? items.value[0],
)

const pilih = ref<Tahap['tahap']>()
const dariAlamat = () => NAMA_TAHAP_API.find((n) => n === rute.query.tahap)
// Ditetapkan sekali agar tahap yang baru ditandai selesai tidak langsung berpindah.
watch(
  [aktif, () => rute.query.tahap],
  ([t, diminta], [, lama]) => {
    if (diminta !== lama && dariAlamat()) pilih.value = dariAlamat()
    else pilih.value ??= dariAlamat() ?? t?.tahap
  },
  { immediate: true },
)
const kini = computed(() => items.value.find((t) => t.tahap === pilih.value) ?? aktif.value)

const lewat = (t: Tahap) =>
  !t.selesai_pada &&
  data.item?.status !== 'terbit' &&
  data.item?.status !== 'batal' &&
  t.tenggat < hariIni.value

function rupa(t: Tahap): { nada: string; ikon: string; teks: string } {
  if (t.selesai_pada) return { nada: 'selesai', ikon: '✓', teks: 'Selesai' }
  if (lewat(t)) {
    return { nada: 'telat', ikon: '▲', teks: `Telat ${selisihHari(t.tenggat, hariIni.value)} hari` }
  }
  if (t.tenggat === hariIni.value) return { nada: 'kini', ikon: '●', teks: 'Hari ini' }
  const nanti = sesudahTerbit(t) && data.item?.status !== 'terbit'
  return { nada: 'biasa', ikon: '○', teks: nanti ? 'Sesudah terbit' : 'Belum' }
}

/** Tombol hapus butir hanya tampil dalam mode ubah, agar tidak terhapus sekali sentuh. */
const modeUbah = ref(false)
watch([() => data.item?.id, () => kini.value?.tahap], () => (modeUbah.value = false))

/** Ketikan yang belum disimpan, per tahap. */
const butirBaru = ref<Record<string, string>>({})
const tenggatBaru = ref<Record<string, string>>({})
// Jadwal digeser: ketikan tenggat lama tidak berlaku lagi.
watch(
  () => data.item?.jadwal_pada,
  () => (tenggatBaru.value = {}),
)

/** true bila berhasil. Daftar dimuat ulang sebelum aksi berikutnya diizinkan. */
function aksiTahap(aksi: (id: string) => Promise<unknown>): Promise<boolean> {
  const id = data.item?.id
  if (id === undefined) return Promise.resolve(false)
  return data.jalankan(async () => {
    await aksi(id)
    // Papan membaca tahap dari jawaban kalender, jadi ikut disegarkan.
    if (data.item?.id === id) await Promise.all([data.muatTahap(), kalender.muatPapan()])
  })
}
const ubahTahap = (t: Tahap, isi: UbahanTahap) => aksiTahap((id) => api.ubahTahap(id, t.tahap, isi))
const siapkan = () => aksiTahap((id) => api.siapkanTahap(id))

/** Centang mengikuti data server, jadi kembalikan dulu sampai jawaban datang. */
function centangButir(t: Tahap, urutan: number, peristiwa: Event) {
  const isian = peristiwa.target as HTMLInputElement
  const selesai = isian.checked
  isian.checked = !selesai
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

const sudah = (t: Tahap) => t.daftar_periksa.filter((b) => b.selesai).length
</script>

<template>
  <section aria-labelledby="judul-persiapan">
    <h2 id="judul-persiapan" class="sr">Persiapan</h2>
    <KeadaanMemuat v-if="data.tahap.memuat">Memuat persiapan...</KeadaanMemuat>
    <KotakGagal
      v-if="data.tahap.galat"
      judul="Persiapan gagal dimuat"
      :pesan="data.tahap.galat"
      aksi="ulang-tahap"
      @ulang="data.muatTahap"
    />

    <template v-if="data.tahap.isi && data.item">
      <KotakKeadaan v-if="bolehSiapkan" judul="Belum ada persiapan.">
        <p>Tahap Riset, Rekam, Edit, Unggah, Klip, dan Bagikan akan dibuatkan.</p>
        <template #aksi>
          <button
            type="button"
            class="btn utama"
            data-aksi="siapkan"
            :disabled="terkunci"
            @click="siapkan"
          >
            Siapkan persiapan
          </button>
        </template>
      </KotakKeadaan>
      <KotakKeadaan v-else-if="!items.length" judul="Belum ada persiapan.">
        <p v-if="data.item.status !== 'terbit'">
          Persiapan hanya untuk episode berstatus Dijadwalkan yang punya jadwal.
        </p>
      </KotakKeadaan>

      <div v-if="kini" class="dua">
        <ul class="tahap">
          <li v-for="t in items" :key="t.tahap">
            <button
              type="button"
              :data-pilih-tahap="t.tahap"
              :class="rupa(t).nada"
              :aria-current="t.tahap === kini.tahap ? 'true' : undefined"
              @click="pilih = t.tahap"
            >
              <span class="ikon" aria-hidden="true">{{ rupa(t).ikon }}</span>
              <span class="nama">
                <b>{{ NAMA_TAHAP[t.tahap] }}</b>
                <span>{{ rupa(t).teks }}</span>
              </span>
              <span class="mono">{{ tanggalPendek(t.tenggat) }}</span>
            </button>
          </li>
        </ul>

        <div :key="kini.tahap" class="rincian" :data-tahap="kini.tahap">
          <div class="antara">
            <h3 class="wide">{{ NAMA_TAHAP[kini.tahap] }}</h3>
            <span v-if="kini.daftar_periksa.length" class="mono">
              {{ sudah(kini) }} dari {{ kini.daftar_periksa.length }} butir
            </span>
          </div>
          <p :class="{ merah: lewat(kini) }">
            Tenggat: {{ tanggalData(kini.tenggat) }}.
            <template v-if="kini.selesai_pada">Sudah selesai.</template>
            <template v-else-if="lewat(kini)">Lewat tenggat.</template>
          </p>
          <div class="baris">
            <form class="baris" data-form="tenggat" @submit.prevent="simpanTenggat(kini)">
              <label class="bidang">
                Tenggat {{ NAMA_TAHAP[kini.tahap] }}
                <input
                  type="date"
                  name="tenggat"
                  required
                  :value="tenggatBaru[kini.tahap] ?? kini.tenggat"
                  @input="tenggatBaru[kini.tahap] = ($event.target as HTMLInputElement).value"
                />
              </label>
              <button
                v-show="(tenggatBaru[kini.tahap] ?? kini.tenggat) !== kini.tenggat"
                type="submit"
                class="btn"
                :disabled="terkunci"
              >
                Simpan tenggat
              </button>
            </form>
            <button
              type="button"
              class="btn"
              :class="{ go: !kini.selesai_pada }"
              data-aksi="selesai"
              :disabled="terkunci"
              @click="ubahTahap(kini, { selesai: !kini.selesai_pada })"
            >
              {{ kini.selesai_pada ? 'Batalkan selesai' : 'Tandai tahap selesai' }}
            </button>
          </div>

          <p v-if="!kini.daftar_periksa.length">Daftar periksa kosong.</p>
          <ul v-else class="butir">
            <li v-for="(butir, i) in kini.daftar_periksa" :key="i">
              <label>
                <input
                  type="checkbox"
                  data-aksi="butir"
                  :checked="butir.selesai"
                  :disabled="terkunci"
                  @change="centangButir(kini, i, $event)"
                />
                <span :class="{ coret: butir.selesai }">{{ butir.teks }}</span>
              </label>
              <button
                v-if="modeUbah"
                type="button"
                class="hapus"
                data-aksi="hapus-butir"
                :aria-label="`Hapus butir: ${butir.teks}`"
                :disabled="terkunci"
                @click="hapusButir(kini, i)"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </li>
          </ul>
          <button
            v-if="kini.daftar_periksa.length"
            type="button"
            class="btn thin"
            data-aksi="mode-ubah"
            @click="modeUbah = !modeUbah"
          >
            {{ modeUbah ? 'Selesai mengubah' : 'Hapus butir' }}
          </button>

          <form
            v-if="kini.daftar_periksa.length < MAKS_BUTIR"
            class="baris tambah"
            data-form="butir"
            @submit.prevent="tambahButir(kini)"
          >
            <label class="bidang">
              Butir baru {{ NAMA_TAHAP[kini.tahap] }}
              <input v-model="butirBaru[kini.tahap]" name="butir" maxlength="200" required />
              <small>Maksimal {{ MAKS_BUTIR }} butir per tahap.</small>
            </label>
            <button type="submit" class="btn" :disabled="terkunci">Tambah</button>
          </form>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.dua {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 48px;
  align-items: start;
}
.tahap button {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 12px;
  width: 100%;
  min-height: 64px;
  padding: 8px 12px 8px 0;
  border: 0;
  border-bottom: 1px solid var(--hair);
  border-radius: var(--sudut-kecil);
  text-align: left;
  font-weight: 400;
}
.tahap button[aria-current] {
  background: var(--paper);
  box-shadow: inset -6px 0 0 var(--ink);
}
.ikon {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  background: var(--soft);
}
.selesai .ikon {
  background: var(--ink);
  color: var(--bg);
}
.telat .ikon {
  background: var(--coral);
  color: var(--di-coral);
}
.kini .ikon {
  background: var(--lime);
  color: var(--di-terang);
}
.nama {
  display: flex;
  flex-direction: column;
}
.telat .nama span {
  color: var(--late);
  font-weight: 600;
}
.antara {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}
.rincian h3 {
  margin: 0;
}
.baris {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.6rem;
}
.baris .bidang {
  margin: 0;
}
.butir {
  margin: 1rem 0;
}
.butir li {
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid var(--hair);
}
.butir label {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  min-width: 0;
  min-height: 52px;
  font-size: 17px;
}
.butir input {
  width: 26px;
  height: 26px;
}
.coret {
  text-decoration: line-through;
  color: var(--mut);
}
.hapus {
  width: 44px;
  padding: 0;
  border: 0;
}
.tambah {
  margin-top: 1rem;
}
.tambah .bidang {
  flex: 1 1 14rem;
}
.tambah .btn {
  margin-bottom: 1.3rem;
}
@container halaman (max-width: 900px) {
  .dua {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
}
</style>
