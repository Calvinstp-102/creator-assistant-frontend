<script setup lang="ts">
// Halaman satu episode: kepala pita, empat tab, dan dialog ubah/hapus.
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import { computed, nextTick, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { GalatApi, pesanGalat, POLA_UUID } from '../../../global/api'
import { api } from '../../rencana/api'
import DialogEpisode from '../../rencana/components/DialogEpisode.vue'
import DialogHapus from '../../../global/components/DialogHapus.vue'
import DrafKerangka from '../components/DrafKerangka.vue'
import DrafPaket from '../components/DrafPaket.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import TabPersiapan from '../components/TabPersiapan.vue'
import TabSesudah from '../components/TabSesudah.vue'
import { angka, NAMA_STATUS, NAMA_TAHAP, tanggalLengkap } from '../../../global/format'
import { hariIniDi, selisihHari, strip } from '../../../global/jadwal'
import { useAkunStore } from '../../akun/stores/akun'
import { useDrafStore } from '../stores/draf'
import { useEpisodeStore } from '../stores/episode'
import { useKalenderStore } from '../../rencana/stores/kalender'

const TAB = [
  ['persiapan', 'Persiapan'],
  ['kerangka', 'Kerangka'],
  ['paket', 'Paket terbit'],
  ['sesudah', 'Sesudah terbit'],
] as const
type Tab = (typeof TAB)[number][0]

const rute = useRoute()
const router = useRouter()
const akun = useAkunStore()
const data = useEpisodeStore()
const kalender = useKalenderStore()
const draf = useDrafStore()

const keadaan = ref<'memuat' | 'ada' | 'tidak-ada' | 'gagal'>('memuat')
const galatMuat = ref('')
/** Tab bila alamat tidak menyebutnya; ditetapkan sekali saat episode dibuka. */
const bawaan = ref<Tab>('persiapan')
const judul = useTemplateRef<HTMLElement>('judul')
// Naik tiap episode diminta; jawaban untuk episode lama dibuang.
let urutan = 0

async function muat(): Promise<void> {
  const ini = ++urutan
  const teks = String(rute.params.id)
  data.tutup()
  keadaan.value = 'memuat'
  // Dialog dan hasil hapus milik episode sebelumnya.
  dialog.value = undefined
  galatHapus.value = ''
  mengirim.value = false
  if (!POLA_UUID.test(teks)) {
    keadaan.value = 'tidak-ada'
    return
  }
  try {
    const { data: item } = await api.satuKalender(teks)
    if (ini !== urutan) return
    bawaan.value = item.status === 'terbit' ? 'sesudah' : 'persiapan'
    keadaan.value = 'ada'
    void data.buka(item)
    await nextTick()
    judul.value?.focus()
  } catch (e) {
    if (ini !== urutan) return
    if (e instanceof GalatApi && e.status === 404) {
      keadaan.value = 'tidak-ada'
      return
    }
    galatMuat.value = pesanGalat(e)
    keadaan.value = 'gagal'
  }
}

const dialog = ref<'ubah' | 'hapus'>()
const mengirim = ref(false)
const galatHapus = ref('')

watch(() => rute.params.id, muat, { immediate: true })
onUnmounted(() => {
  urutan++
  data.tutup()
})

const item = computed(() => (keadaan.value === 'ada' ? data.item : null))
// Galat aksi tampil di atas tab; tombol pemicunya bisa jauh di bawah (HP).
const kotakGalat = useTemplateRef<HTMLElement>('kotakGalat')
watch(
  () => data.galat,
  async (pesan) => {
    if (!pesan) return
    await nextTick()
    kotakGalat.value?.scrollIntoView?.({ block: 'center' })
  },
)
watch(
  () => item.value?.id,
  (id) => {
    if (id !== undefined) void draf.muat(id)
  },
)

const tab = computed<Tab>(() => TAB.find(([k]) => k === rute.query.tab)?.[0] ?? bawaan.value)
const keTab = (k: Tab) => ({ query: { tab: k } })

const entri = computed(() => (item.value ? draf.daftar[item.value.id] : undefined))
const server = computed(() => entri.value?.keadaan.isi?.data)
const sisa = (h: { terpakai: number; batas: number }) => angka(Math.max(0, h.batas - h.terpakai))

const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))

/** Label keadaan: yang paling mendesak dulu. */
const tanda = computed(() => {
  const i = item.value
  if (!i) return null
  if (i.status === 'terbit') return { nada: 'lime', ikon: '✓', teks: 'Terbit' }
  if (i.status === 'batal') return { nada: 'soft', ikon: '✕', teks: 'Batal' }
  const { sel } = strip({ ...i, tahap: data.tahap.isi?.data.items ?? [] }, hariIni.value)
  const tahapSaja = sel.filter((s) => s.kunci !== 'terbit')
  const nama = (kunci: string) => NAMA_TAHAP[kunci as keyof typeof NAMA_TAHAP]
  const telat = tahapSaja.find((s) => s.keadaan === 'telat')
  if (telat) {
    const lewat = selisihHari(telat.tanggal, hariIni.value)
    return { nada: 'coral', ikon: '▲', teks: `${nama(telat.kunci)} telat ${lewat} hari` }
  }
  const kini = tahapSaja.find((s) => s.keadaan === 'kini')
  if (kini) return { nada: 'lime', ikon: '●', teks: `${nama(kini.kunci)} jatuh tempo hari ini` }
  return { nada: 'soft', ikon: '○', teks: NAMA_STATUS[i.status] }
})

/** Tamu hanya dibaca dari bahan kerangka yang tersimpan. */
const tamu = computed(() => {
  const bahan = server.value?.kerangka?.bahan
  if (!bahan) return ''
  if (!bahan.ada_tamu) return 'tanpa tamu'
  return bahan.tamu ? `tamu: ${bahan.tamu}` : 'ada tamu'
})

const keterangan = computed(() => {
  const i = item.value
  if (!i) return ''
  let kapan = 'Belum ada tanggal'
  if (i.terbit_pada) kapan = `Terbit ${tanggalLengkap(i.terbit_pada)}`
  else if (i.jadwal_pada) {
    const awalan = i.status === 'batal' ? 'Dulu dijadwalkan' : 'Dijadwalkan'
    kapan = `${awalan} ${tanggalLengkap(i.jadwal_pada)}`
  }
  return tamu.value ? `${kapan} · ${tamu.value}` : kapan
})

function tandaiTerbit() {
  const id = item.value?.id
  if (id !== undefined) void data.jalankan(() => kalender.ubah(id, { status: 'terbit' }))
}

async function hapus() {
  const id = item.value?.id
  if (id === undefined) return
  const ini = urutan
  mengirim.value = true
  galatHapus.value = ''
  try {
    await kalender.hapus(id)
    // Sudah pindah ke episode atau halaman lain: jangan ditarik.
    if (rute.params.id !== id) return
    kalender.fokusJadwal = true
    await router.replace('/kalender')
  } catch (e) {
    if (ini === urutan) galatHapus.value = pesanGalat(e)
  }
  if (ini === urutan) mengirim.value = false
}
</script>

<template>
  <main class="episode">
    <div v-if="keadaan !== 'ada' || !item" class="luar">
      <!-- Item sudah dibuang dari store selagi hapus belum selesai. -->
      <KeadaanMemuat v-if="mengirim">Menghapus episode...</KeadaanMemuat>
      <KeadaanMemuat v-else-if="keadaan === 'memuat'">Memuat episode...</KeadaanMemuat>
      <KotakKeadaan v-else-if="keadaan === 'gagal'" nada="gagal" judul="Episode gagal dimuat">
        <p role="alert">{{ galatMuat }}</p>
        <template #aksi>
          <button type="button" class="btn" data-aksi="ulang-episode" @click="muat">
            Coba lagi
          </button>
        </template>
      </KotakKeadaan>
      <KotakKeadaan v-else-if="keadaan === 'tidak-ada'" judul="Episode tidak ditemukan">
        <p>Mungkin sudah dihapus, atau alamatnya keliru.</p>
        <template #aksi>
          <RouterLink to="/kalender" class="btn utama">Buka Jadwal</RouterLink>
        </template>
      </KotakKeadaan>
    </div>

    <div v-else :key="item.id">
      <section class="pita" aria-labelledby="judul-episode">
        <div class="pad">
          <div class="antara">
            <RouterLink to="/kalender" class="balik">
              <span aria-hidden="true">‹</span> Jadwal
            </RouterLink>
            <div class="alat">
              <button
                v-if="item.status === 'ide' || item.status === 'dijadwalkan'"
                type="button"
                class="btn thin"
                data-aksi="panel-terbit"
                :disabled="data.sibuk"
                @click="tandaiTerbit"
              >
                Tandai terbit
              </button>
              <button
                type="button"
                class="btn thin"
                data-aksi="ubah-jadwal"
                @click="dialog = 'ubah'"
              >
                Ubah
              </button>
              <button
                type="button"
                class="btn thin"
                data-aksi="hapus-episode"
                @click="((galatHapus = ''), (dialog = 'hapus'))"
              >
                Hapus
              </button>
            </div>
          </div>
          <span v-if="tanda" class="tag" :class="tanda.nada">
            <span aria-hidden="true">{{ tanda.ikon }}</span> {{ tanda.teks }}
          </span>
          <h1 id="judul-episode" ref="judul" tabindex="-1">{{ item.judul }}</h1>
          <p class="sub">{{ keterangan }}</p>
        </div>
        <nav class="tab" aria-label="Bagian episode">
          <RouterLink
            v-for="([kunci, nama], n) in TAB"
            :key="kunci"
            :to="keTab(kunci)"
            replace
            :data-tab="kunci"
            :class="{ kini: tab === kunci }"
            :aria-current="tab === kunci ? 'step' : 'false'"
          >
            <span class="mono" aria-hidden="true">{{ n + 1 }}</span>
            {{ nama }}
          </RouterLink>
        </nav>
      </section>

      <div class="pad isi">
        <p v-if="data.galat" ref="kotakGalat" role="alert">{{ data.galat }}</p>

        <TabPersiapan v-show="tab === 'persiapan'" />

        <div v-if="entri" v-show="tab === 'kerangka' || tab === 'paket'">
          <KeadaanMemuat v-if="entri.keadaan.memuat">Memuat draf...</KeadaanMemuat>
          <KotakGagal
            v-if="entri.keadaan.galat"
            judul="Draf gagal dimuat"
            :pesan="entri.keadaan.galat"
            aksi="ulang-draf"
            @ulang="draf.muat(item.id)"
          />
          <template v-if="server">
            <p data-uji="kuota-draf" class="kecil">
              Sisa kuota (bersama Tanya): {{ sisa(server.kuota.harian) }} dari
              {{ angka(server.kuota.harian.batas) }} hari ini, {{ sisa(server.kuota.bulanan) }} dari
              {{ angka(server.kuota.bulanan.batas) }} bulan ini. Tiap draf memakai satu.
            </p>
            <p v-if="!server.tersedia" role="note">
              Draf baru belum bisa dibuat: kuota habis atau layanan AI belum siap.
            </p>
            <DrafKerangka v-show="tab === 'kerangka'" :id="item.id" :aktif="tab === 'kerangka'" />
            <DrafPaket v-show="tab === 'paket'" :id="item.id" :aktif="tab === 'paket'" />
          </template>
        </div>

        <TabSesudah v-show="tab === 'sesudah'" />
      </div>

      <DialogEpisode
        v-if="dialog === 'ubah'"
        :item="item"
        :hari-ini="hariIni"
        @tutup="dialog = undefined"
      />
      <DialogHapus
        v-else-if="dialog === 'hapus'"
        :judul="item.judul"
        :galat="galatHapus"
        :mengirim="mengirim"
        @batal="dialog = undefined"
        @hapus="hapus"
      />
    </div>
  </main>
</template>

<style scoped>
main.episode {
  max-width: none;
  padding: 0;
}
.luar,
.pad,
.tab {
  max-width: 1440px;
  margin: 0 auto;
  padding: 32px 56px;
}
.luar {
  padding-top: 24px;
}
.pita {
  /* Di atas pita gelap, garis dan teks memakai warna pita. */
  --ink: var(--tapeink);
  --hair: var(--tapeline);
  --bg: var(--tape);
  background: var(--tape);
  color: var(--tapeink);
  overflow-wrap: anywhere;
}
.pita .pad {
  padding-top: 16px;
  padding-bottom: 16px;
}
.antara {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-bottom: 0.75rem;
}
.balik {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  text-decoration: none;
}
.alat {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.tag.coral {
  background: var(--coral);
  color: var(--di-coral);
}
.tag.soft {
  background: var(--tapeline);
}
h1 {
  margin: 0.5rem 0 0.25rem;
  font-size: clamp(22px, 2.8vw, 34px);
}
.sub {
  margin: 0;
  color: var(--tapemut);
}
.tab {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding-top: 0;
  padding-bottom: 16px;
}
.tab a {
  display: flex;
  flex: 1 1 140px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 52px;
  border-radius: var(--sudut-kartu);
  background: var(--tapeline);
  text-decoration: none;
}
.tab a.kini {
  background: var(--lime);
  color: var(--di-terang);
  font-weight: 800;
}
.isi {
  overflow-wrap: anywhere;
}
@media (max-width: 700px) {
  .luar,
  .pad {
    padding-left: 14px;
    padding-right: 14px;
  }
  .tab {
    padding-left: 14px;
    padding-right: 14px;
  }
  .tab a {
    flex-basis: 40%;
  }
}
</style>
