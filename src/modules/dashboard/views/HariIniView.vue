<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  api as apiRencana,
  ambilRentang,
  type BulanKalender,
  type Tunggakan,
} from '../../rencana/api'
import { api as apiEpisode, type KeadaanDraf } from '../../episode/api'
import { type MetaData, type NamaTahap } from '../../../global/api'
import { api as apiDashboard, type Ringkasan } from '../api'
import { api as apiTanya } from '../../tanya/api'
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import IkonGaris from '../../../global/components/IkonGaris.vue'
import PitaKerja from '../components/PitaKerja.vue'
import { angka, jamMenit, NAMA_TAHAP, tanggalData, tanggalLengkap } from '../../../global/format'
import { gabung, hariIniDi, selisihHari, strip, tambahHari } from '../../../global/jadwal'
import { tanggalPendek, type SelTahap, type Strip } from '../../../global/jadwal'
import { modulAktif } from '../../../global/app'
import { useAkunStore } from '../../akun/stores/akun'
import { useChatStore } from '../../tanya/stores/chat'
import { useDashboardStore } from '../stores/dashboard'
import { useEpisodeStore } from '../../episode/stores/episode'
import { useKanalStore } from '../../kanal/stores/kanal'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'

const akun = useAkunStore()
const kanal = useKanalStore()
const dashboard = useDashboardStore()
const episode = useEpisodeStore()
const chat = useChatStore()
const router = useRouter()
// Bagian milik modul lain hanya tampil, dan API-nya hanya dipanggil, bila modulnya aktif.
const adaRencana = modulAktif('rencana')
const adaEpisode = modulAktif('episode')
const adaTanya = modulAktif('tanya')

/** Pita: dua hari ke belakang, dua belas ke depan. */
const HARI_KERJA = 15
const hariIni = computed(() => hariIniDi(akun.pengguna?.zona_waktu))
const awalKerja = computed(() => tambahHari(hariIni.value, -2))

const jadwal = ref<Bagian<BulanKalender>>(awal())
const isiJadwal = pemuat<BulanKalender>(jadwal, true)
const muatJadwal = () => isiJadwal.muat(() => ambilRentang(awalKerja.value, HARI_KERJA))
const tunggakan = ref<Bagian<Tunggakan>>(awal())
const isiTunggakan = pemuat<Tunggakan>(tunggakan, true)
const muatTunggakan = () => isiTunggakan.muat(() => apiRencana.tertunggak())

const siap = computed(() => jadwal.value.isi !== null && !tunggakan.value.memuat)
const strips = computed(() =>
  gabung(jadwal.value.isi?.data.items ?? [], tunggakan.value.isi?.data.items ?? [])
    .filter((i) => i.status !== 'batal')
    .map((i) => strip(i, hariIni.value)),
)

interface Tugas {
  s: Strip
  t: SelTahap
}
/** Semua yang belum selesai, urut tanggal: yang paling lama lewat di depan. */
const tugas = computed<Tugas[]>(() =>
  strips.value
    .flatMap((s) =>
      s.sel
        .filter(
          (t) =>
            t.keadaan !== 'ok' && !(t.kunci === 'terbit' && (s.usai || s.item.status === 'ide')),
        )
        .map((t) => ({ s, t })),
    )
    .sort((a, b) => a.t.tanggal.localeCompare(b.t.tanggal)),
)
const telat = computed(() => tugas.value.filter((x) => x.t.keadaan === 'telat'))
const kini = computed(() => tugas.value.filter((x) => x.t.keadaan === 'kini'))
const utama = computed(() => telat.value[0] ?? kini.value[0])
const berikut = computed(() => tugas.value.find((x) => x !== utama.value))

const BENDA: Record<string, string> = {
  riset: 'riset',
  rekam: 'rekaman',
  edit: 'editan',
  unggah: 'unggahan',
  klip: 'klip',
  bagikan: 'pembagian',
  terbit: 'jadwal terbit',
}
const namaDepan = computed(() => akun.pengguna?.nama.split(' ')[0] ?? '')

const kalimat = computed(() => {
  const u = utama.value
  if (u) {
    const lewat = u.t.keadaan === 'telat'
    return {
      awalan: `${BENDA[u.t.kunci]} “${u.s.item.judul}”`,
      sorot: lewat ? 'ketinggalan.' : 'jatuh hari ini.',
      nada: lewat ? 'coral' : 'lime',
    }
  }
  if (!strips.value.length) return { awalan: 'belum ada', sorot: 'episode.', nada: 'lime' }
  // Tanpa daftar tunggakan, "aman" tidak bisa dipastikan.
  if (tunggakan.value.galat) return { awalan: 'ini', sorot: 'jadwalmu.', nada: 'lime' }
  return { awalan: 'semuanya', sorot: 'aman.', nada: 'lime' }
})

const tanggalHari = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })

const judulHari = computed(() => tanggalLengkap(hariIni.value))

// Daftar periksa tahap yang disorot.
const tahapUtama = computed(() =>
  utama.value && utama.value.t.kunci !== 'terbit' ? (utama.value.t.kunci as NamaTahap) : undefined,
)
const idUtama = computed(() => (tahapUtama.value ? utama.value!.s.item.id : undefined))
const detail = computed(() =>
  episode.item?.id === idUtama.value
    ? episode.tahap.isi?.data.items.find((t) => t.tahap === tahapUtama.value)
    : undefined,
)
/** Butir yang dicentang di halaman ini tetap tampil, supaya bisa dibatalkan. */
const baruDicentang = ref(new Set<number>())
const butir = computed(() =>
  (detail.value?.daftar_periksa ?? [])
    .map((b, i) => ({ ...b, i }))
    .filter((b) => !b.selesai || baruDicentang.value.has(b.i)),
)
const sisaButir = computed(() => butir.value.filter((b) => !b.selesai).length)
const sudahLain = computed(() => (detail.value?.daftar_periksa.length ?? 0) - butir.value.length)

watch(
  () => [idUtama.value, tahapUtama.value],
  () => {
    baruDicentang.value = new Set()
    if (idUtama.value === undefined) episode.tutup()
    else void episode.buka(utama.value!.s.item)
  },
  { immediate: true },
)

async function ubahTahap(isi: Parameters<typeof apiEpisode.ubahTahap>[2]): Promise<boolean> {
  const id = idUtama.value
  const nama = tahapUtama.value
  if (id === undefined || !nama) return false
  return episode.jalankan(async () => {
    await apiEpisode.ubahTahap(id, nama, isi)
    await episode.muatTahap()
  })
}

function centang(urutan: number) {
  const daftar = detail.value?.daftar_periksa
  if (!daftar) return
  baruDicentang.value.add(urutan)
  void ubahTahap({
    daftar_periksa: daftar.map((b, i) => (i === urutan ? { ...b, selesai: !b.selesai } : b)),
  })
}

async function tandaiSelesai() {
  if (await ubahTahap({ selesai: true })) await Promise.all([muatJadwal(), muatTunggakan()])
}

// Tamu dan kerangka episode pada tugas berikutnya.
const draf = ref<Bagian<KeadaanDraf>>(awal())
const isiDraf = pemuat<KeadaanDraf>(draf)
watch(
  () => berikut.value?.s.item.id,
  (id) => {
    isiDraf.kosongkan()
    if (adaEpisode && id !== undefined) void isiDraf.muat(() => apiEpisode.draf(id))
  },
  { immediate: true },
)
const kerangka = computed(() => draf.value.isi?.data.kerangka)

const belumSiap = computed(() =>
  strips.value
    .filter(
      (s) =>
        s.item.status === 'dijadwalkan' &&
        !!s.item.jadwal_pada &&
        s.item.jadwal_pada >= hariIni.value &&
        !s.item.tahap.some((t) => t.tahap !== 'klip' && t.tahap !== 'bagikan'),
    )
    .sort((a, b) => a.item.jadwal_pada!.localeCompare(b.item.jadwal_pada!)),
)

const target = computed(() => jadwal.value.isi?.data.target)
const jadwalBerikut = computed(() =>
  strips.value
    .map((s) => s.item)
    .filter((i) => i.status === 'dijadwalkan' && !!i.jadwal_pada && i.jadwal_pada >= hariIni.value)
    .sort((a, b) => a.jadwal_pada!.localeCompare(b.jadwal_pada!))
    .at(0),
)

// Ringkasan kanal selalu 28 hari, tidak mengikuti pilihan periode di halaman Kanal.
const daftarKanal = computed(() => (kanal.keadaan.jenis === 'berhasil' ? kanal.keadaan.daftar : []))
const dipilih = computed(
  () => daftarKanal.value.find((k) => k.id === dashboard.kanalId) ?? daftarKanal.value[0],
)
const ringkasan = ref<Bagian<Ringkasan, MetaData>>(awal())
const isiRingkasan = pemuat<Ringkasan, MetaData>(ringkasan)
const muatRingkasan = async () => {
  const id = dipilih.value?.id
  if (id !== undefined) await isiRingkasan.muat(() => apiDashboard.ringkasan(id, 28))
}
async function muatKanal() {
  await kanal.muat()
  await muatRingkasan()
}

const angkaKanal = computed(() => {
  const isi = ringkasan.value.isi?.data
  return [
    ['penayangan', angka(isi?.agregat?.views)],
    ['waktu tonton', jamMenit(isi?.agregat?.menit_ditonton)],
    ['subscriber didapat', angka(isi?.agregat?.sub_masuk)],
    ['total subscriber', angka(isi?.sub_total?.nilai)],
  ]
})

const tanya = ref('')
async function kirimTanya() {
  const isi = tanya.value.trim()
  if (isi) chat.titipkan(isi)
  await router.push('/chat')
  if (!isi) return
  // Kuota habis: pertanyaan tetap di kotak, percakapan kosong tidak dibuat.
  const tersedia = await apiTanya.kuota().then(
    ({ data }) => data.tersedia,
    () => true,
  )
  // Selagi menunggu, pengguna bisa sudah mengubah pertanyaan atau pindah percakapan.
  if (tersedia && chat.dipilih === null && chat.titipan === isi) await chat.kirimTitipan()
}

const tujuan = (id: string, tab?: string) =>
  adaEpisode ? { path: `/episode/${id}`, query: tab ? { tab } : {} } : { path: '/kalender' }

onMounted(() => Promise.all([muatKanal(), ...(adaRencana ? [muatJadwal(), muatTunggakan()] : [])]))
onUnmounted(episode.tutup)
</script>

<template>
  <main class="hari-ini">
    <div v-if="!adaRencana" class="pad">
      <p class="mono redup">{{ judulHari }}</p>
      <h1>Hari ini</h1>
    </div>

    <section v-if="adaRencana" class="pad buka" :aria-busy="jadwal.memuat || tunggakan.memuat">
      <div class="kiri">
        <p class="mono redup">
          <span data-bagian="hari">{{ judulHari }}</span>
          <template v-if="dipilih"> · {{ dipilih.judul ?? 'Kanal tanpa judul' }}</template>
        </p>

        <p v-if="!siap && !jadwal.galat" role="status">Memuat jadwal...</p>
        <template v-if="jadwal.galat">
          <p role="alert">{{ jadwal.galat }}</p>
          <button type="button" data-aksi="ulang-jadwal" @click="muatJadwal">Coba lagi</button>
        </template>
        <template v-if="tunggakan.galat">
          <p role="alert">Episode yang lewat tenggat gagal dimuat. {{ tunggakan.galat }}</p>
          <button type="button" data-aksi="ulang-tunggakan" @click="muatTunggakan">
            Coba lagi
          </button>
        </template>
        <p v-if="tunggakan.isi?.data.terpotong" role="status">
          Lebih dari 50 episode lewat tenggat, hanya 50 yang diambil.
        </p>

        <template v-if="siap">
          <h1>
            {{ namaDepan }}, {{ kalimat.awalan }}
            <span class="sorot" :class="kalimat.nada">{{ kalimat.sorot }}</span>
          </h1>

          <p data-bagian="tagihan" class="lede">
            <template v-if="utama">
              <template v-if="utama.t.kunci === 'terbit'">Jadwal terbitnya</template>
              <template v-else>Tenggat {{ NAMA_TAHAP[tahapUtama!].toLowerCase() }}nya</template>
              {{ tanggalHari(utama.t.tanggal) }}.
              <template v-if="sisaButir">Tinggal {{ angka(sisaButir) }} butir.</template>
              <!-- Spasi ditulis eksplisit: Vue membuang spasi di antara dua template. -->
              <template v-if="telat.length > 1">
                {{ ' ' }}
                <RouterLink to="/kalender">
                  {{ angka(telat.length - 1) }} tenggat lain juga lewat</RouterLink
                >.
              </template>
              <template v-if="telat.length && kini[0]">
                {{ ' ' }}{{ kini[0].t.nama }} “{{ kini[0].s.item.judul }}” jatuh hari ini.
              </template>
              <template v-if="kini.length > 1">
                {{ ' ' }}
                <RouterLink to="/kalender">
                  {{ angka(kini.length - 1) }} lagi jatuh hari ini</RouterLink
                >.
              </template>
            </template>
            <template v-else-if="!strips.length">
              Belum ada episode di sekitar hari ini.
              {{ adaEpisode ? 'Jadwalkan satu, atau mulai dari ide.' : 'Jadwalkan satu.' }}
            </template>
            <template v-else-if="!tunggakan.galat">
              Tidak ada tenggat yang lewat atau jatuh hari ini.
            </template>
          </p>

          <p v-if="episode.tahap.galat && idUtama !== undefined" role="alert">
            {{ episode.tahap.galat }}
          </p>
          <p v-if="episode.galat" role="alert">{{ episode.galat }}</p>
          <ul v-if="butir.length" class="butir">
            <li v-for="b in butir" :key="b.i">
              <button
                type="button"
                role="checkbox"
                :aria-checked="b.selesai"
                :disabled="episode.sibuk"
                @click="centang(b.i)"
              >
                <span class="kotak" aria-hidden="true">{{ b.selesai ? '✓' : '' }}</span>
                <span :class="{ coret: b.selesai }">{{ b.teks }}</span>
              </button>
            </li>
          </ul>

          <div class="aksi">
            <template v-if="utama">
              <RouterLink :to="tujuan(utama.s.item.id)" class="btn go">
                <template v-if="!adaEpisode">Buka Jadwal</template>
                <template v-else>
                  {{ tahapUtama ? `Lanjutkan ${utama.t.nama.toLowerCase()}` : 'Buka episode' }}
                </template>
              </RouterLink>
              <button
                v-if="detail && !sisaButir"
                type="button"
                class="btn"
                data-aksi="tahap-selesai"
                :disabled="episode.sibuk"
                @click="tandaiSelesai"
              >
                Tandai tahap selesai
              </button>
              <RouterLink v-if="adaEpisode" :to="tujuan(utama.s.item.id)" class="btn thin">
                {{ tahapUtama ? 'Ubah tenggat' : 'Ubah jadwal' }}
              </RouterLink>
              <span v-if="sudahLain > 0" class="redup">
                {{ angka(sudahLain) }} butir lain sudah selesai
              </span>
            </template>
            <template v-else>
              <RouterLink to="/kalender" class="btn go">Buka Jadwal</RouterLink>
              <RouterLink v-if="adaEpisode" to="/ide" class="btn thin">Lihat ide</RouterLink>
            </template>
          </div>
        </template>
      </div>

      <div v-if="siap" class="kanan">
        <div v-if="telat[0]" class="telat">
          <span class="sr">Telat {{ selisihHari(telat[0].t.tanggal, hariIni) }} hari</span>
          <div class="wide besar" aria-hidden="true">
            −{{ selisihHari(telat[0].t.tanggal, hariIni) }}
          </div>
          <div class="wide keterangan" aria-hidden="true">hari dari tenggat</div>
        </div>
        <div v-if="berikut" class="berikut">
          <span class="label">
            {{
              berikut.t.keadaan === 'telat'
                ? `Juga telat, tenggat ${tanggalHari(berikut.t.tanggal)}`
                : berikut.t.keadaan === 'kini'
                  ? 'Sesudah itu, hari ini juga'
                  : `Berikutnya, ${tanggalHari(berikut.t.tanggal)}`
            }}
          </span>
          <h2>{{ berikut.t.nama }}: {{ berikut.s.item.judul }}</h2>
          <template v-if="draf.isi">
            <p class="redup">
              <template v-if="kerangka?.bahan.tamu">Tamu: {{ kerangka.bahan.tamu }}. </template>
              {{ kerangka ? 'Kerangka sudah dibuat.' : 'Kerangka belum dibuat.' }}
            </p>
          </template>
          <RouterLink
            :to="tujuan(berikut.s.item.id, draf.isi && !kerangka ? 'kerangka' : undefined)"
            class="btn"
          >
            {{
              !adaEpisode
                ? 'Buka Jadwal'
                : draf.isi && !kerangka
                  ? 'Siapkan kerangka'
                  : 'Buka episode'
            }}
          </RouterLink>
        </div>
      </div>
    </section>

    <PitaKerja
      v-if="siap"
      :awal="awalKerja"
      :jumlah="HARI_KERJA"
      :hari-ini="hariIni"
      :strips="strips"
      :momen="jadwal.isi?.data.momen ?? []"
    >
      <template v-if="adaEpisode && belumSiap[0]">
        “{{ belumSiap[0].item.judul }}” ({{ tanggalPendek(belumSiap[0].item.jadwal_pada!) }}) belum
        disiapkan ·
        <RouterLink :to="tujuan(belumSiap[0].item.id)" class="siapkan">
          Siapkan persiapan
        </RouterLink>
      </template>
      <template v-if="adaEpisode && belumSiap[0]" #hp>
        <p>
          “{{ belumSiap[0].item.judul }}” ({{ tanggalPendek(belumSiap[0].item.jadwal_pada!) }})
          belum disiapkan.
        </p>
        <RouterLink :to="tujuan(belumSiap[0].item.id)" class="btn siapkan-hp">
          Siapkan persiapan
        </RouterLink>
      </template>
    </PitaKerja>

    <section class="pad bawah">
      <div v-if="jadwal.isi" class="target" data-bagian="target">
        <h2>Target {{ target?.periode === 'bulan' ? 'bulan' : 'minggu' }} ini</h2>
        <div v-if="target" class="baris">
          <span
            class="lingkar wide"
            :class="{ tercapai: target.terbit >= target.jumlah }"
            role="img"
            :aria-label="`${target.terbit} dari ${target.jumlah} episode terbit`"
          >
            {{ angka(target.terbit) }}/{{ angka(target.jumlah) }}
          </span>
          <p>
            <template v-if="jadwalBerikut">
              “{{ jadwalBerikut.judul }}” dijadwalkan {{ tanggalHari(jadwalBerikut.jadwal_pada!) }}.
            </template>
            {{ angka(target.jumlah) }} episode per {{ target.periode }}, sampai
            {{ tanggalData(target.sampai) }}.
          </p>
        </div>
        <p v-else>Target belum diatur. <RouterLink to="/pengaturan">Atur target</RouterLink></p>
        <p v-if="target" class="kecil">Dihitung dari jadwalmu, bukan dari YouTube.</p>
      </div>

      <div class="kanal">
        <div class="judul-kanal">
          <h2>Kanal, 28 hari</h2>
          <RouterLink to="/kanal" class="btn thin">
            Buka Kanal <IkonGaris nama="buka" :ukuran="16" />
          </RouterLink>
        </div>

        <p v-if="kanal.keadaan.jenis === 'memuat'" role="status">Memuat kanal...</p>
        <template v-else-if="kanal.keadaan.jenis === 'gagal'">
          <p role="alert">{{ kanal.keadaan.pesan }}</p>
          <button type="button" data-aksi="ulang-kanal" @click="muatKanal">Coba lagi</button>
        </template>
        <p v-else-if="!dipilih">
          Belum ada kanal yang tersambung. <RouterLink to="/kanal">Sambungkan kanal</RouterLink>
        </p>
        <template v-else>
          <p
            v-for="k in daftarKanal.filter((k) => k.status === 'terputus')"
            :key="k.id"
            role="alert"
          >
            Kanal {{ k.judul ?? 'tanpa judul' }} terputus, angkanya tidak diperbarui.
            <RouterLink to="/kanal">Sambungkan lagi di halaman Kanal</RouterLink>.
          </p>
          <p v-if="dipilih.rekam_gagal" role="alert">
            Rekaman terakhir gagal, angka mungkin belum yang terbaru.
          </p>
          <p v-if="ringkasan.memuat" role="status">Memuat ringkasan...</p>
          <template v-if="ringkasan.galat">
            <p role="alert">{{ ringkasan.galat }}</p>
            <button type="button" data-aksi="ulang-ringkasan" @click="muatRingkasan">
              Coba lagi
            </button>
          </template>
          <template v-if="ringkasan.isi">
            <p v-if="ringkasan.isi.meta.kecukupan === 'kosong'">Belum ada angka dari YouTube.</p>
            <template v-else>
              <dl>
                <div v-for="[nama, nilai] in angkaKanal" :key="nama">
                  <dt class="redup">{{ nama }}</dt>
                  <dd class="wide">{{ nilai }}</dd>
                </div>
              </dl>
              <p class="redup">
                <template v-if="ringkasan.isi.meta.data_sampai">
                  Data sampai {{ tanggalData(ringkasan.isi.meta.data_sampai) }}.
                </template>
                <template v-if="ringkasan.isi.meta.kecukupan === 'tipis'">
                  Data masih tipis, belum mencakup 28 hari penuh.
                </template>
              </p>
            </template>
          </template>
          <AsalYoutube />
        </template>
      </div>
    </section>

    <div v-if="adaTanya" class="pad tanya">
      <form @submit.prevent="kirimTanya">
        <label for="tanya" class="wide">Tanya</label>
        <input
          id="tanya"
          v-model="tanya"
          maxlength="1000"
          placeholder="Tanya soal kanalmu"
          autocomplete="off"
        />
        <button type="submit" class="btn go" aria-label="Kirim">
          <IkonGaris nama="kirim" />
        </button>
      </form>
    </div>
  </main>
</template>

<style scoped>
.hari-ini {
  max-width: none;
  padding: 0;
}
.pad {
  padding: 40px 56px;
}
.redup {
  color: var(--mut);
}
h1,
h2,
p {
  margin: 0;
}
h2 {
  font-size: 18px;
}
.buka {
  display: flex;
  align-items: flex-start;
  gap: 48px;
}
.kiri {
  display: flex;
  flex: 1.5;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
  min-width: 0;
}
h1 {
  font-size: clamp(30px, 4vw, 52px);
  line-height: 1.08;
  overflow-wrap: anywhere;
}
.sorot {
  padding: 0 10px;
  border-radius: var(--sudut-tag);
  color: var(--di-terang);
  box-decoration-break: clone;
}
.sorot.coral {
  background: var(--coral);
  color: var(--di-coral);
}
.sorot.lime {
  background: var(--lime);
}
.lede {
  max-width: 560px;
  font-size: 18px;
}
.butir {
  max-width: 420px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.butir button {
  justify-content: flex-start;
  gap: 12px;
  padding: 0;
  border: 0;
  border-radius: var(--sudut-kecil);
  font-weight: 400;
  text-align: left;
}
.kotak {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 2px solid var(--ink);
}
.coret {
  text-decoration: line-through;
}
.aksi {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.kanan {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-end;
  min-width: 0;
}
.telat {
  color: var(--late);
  text-align: right;
}
.besar {
  font-size: clamp(120px, 17vw, 220px);
  line-height: 0.82;
}
.keterangan {
  font-size: 22px;
}
.berikut {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  margin-top: 28px;
  padding-top: 14px;
  border-top: 2px solid var(--ink);
  overflow-wrap: anywhere;
}
.kanan > .berikut:first-child {
  margin-top: 0;
}
.berikut h2 {
  font-family: var(--huruf);
  font-size: 22px;
  font-stretch: 100%;
  font-weight: 600;
}
.label {
  padding: 2px 14px;
  background: var(--lime);
  color: var(--di-terang);
  clip-path: polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%);
  font-size: 13px;
  font-weight: 600;
}
:deep(.siapkan) {
  display: inline-block;
  padding: 12px 0;
  color: var(--aksen-pita);
  font-weight: 600;
}
.siapkan-hp {
  width: 100%;
  border-color: var(--tapeink);
}
.bawah {
  display: flex;
  align-items: flex-start;
  gap: 56px;
}
.target {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 12px;
  width: 300px;
}
.baris {
  display: flex;
  align-items: center;
  gap: 12px;
}
.baris p {
  flex: 1;
}
.lingkar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 88px;
  height: 88px;
  border: 3px dashed var(--ink);
  border-radius: 50%;
}
.lingkar.tercapai {
  border: 6px solid var(--lime);
}
.kanal {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding-top: 16px;
  border-top: 2px solid var(--ink);
}
.judul-kanal {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}
dl {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 32px;
  margin: 0;
}
dl > div {
  display: flex;
  flex-direction: column-reverse;
}
dd {
  margin: 0;
  font-size: clamp(28px, 2.8vw, 36px);
  line-height: 1.2;
}
.tanya {
  padding-top: 0;
}
form {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 8px 8px 20px;
  background: var(--paper);
  border-bottom: 3px solid var(--ink);
  border-radius: var(--sudut-kartu);
}
label {
  font-size: 14px;
}
input#tanya {
  flex: 1;
  min-width: 0;
  min-height: 48px;
  border: 0;
  background: transparent;
  font-size: 17px;
}

@media (max-width: 700px) {
  .pad {
    padding: 24px 18px;
  }
  .tanya {
    padding-top: 0;
  }
  .buka,
  .bawah {
    flex-direction: column;
    align-items: stretch;
  }
  .kiri,
  .kanan {
    flex: none;
  }
  .telat,
  label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .berikut {
    margin-top: 0;
  }
  .target {
    width: auto;
  }
}
</style>
