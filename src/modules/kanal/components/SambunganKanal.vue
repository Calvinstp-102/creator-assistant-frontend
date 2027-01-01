<script setup lang="ts">
// Semua keadaan sambungan dan hasil izin Google.
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pesanGalat } from '../../../global/api'
import { type Kanal } from '../api'
import { tanggalData, waktuZona } from '../../../global/format'
import { PESAN_REKAM } from '../kanalTeks'
import { modulAktif } from '../../../global/app'
import { useAkunStore } from '../../akun/stores/akun'
import { useKanalStore } from '../stores/kanal'
import DialogBingkai from '../../../global/components/DialogBingkai.vue'

const MULAI = '/api/kanal/oauth/mulai'
const adaHariIni = modulAktif('dashboard')

interface Hasil {
  label: string
  judul: string
  isi: string
  nada: 'baik' | 'netral' | 'buruk'
  tombol?: string
}

const HASIL: Record<string, Hasil> = {
  tersambung: {
    label: 'Berhasil',
    judul: 'Kanal tersambung',
    isi: 'Angka muncul sesudah perekaman berikutnya.',
    nada: 'baik',
  },
  ditolak_pengguna: {
    label: 'Dibatalkan',
    judul: 'Izin dibatalkan',
    isi: 'Anda membatalkan pemberian izin. Belum ada yang berubah.',
    nada: 'netral',
    tombol: 'Sambungkan kanal YouTube',
  },
  state_tidak_sah: {
    label: 'Permintaan kedaluwarsa',
    judul: 'Permintaan sambungan sudah tidak berlaku',
    isi: 'Coba sambungkan lagi.',
    nada: 'netral',
    tombol: 'Sambungkan kanal YouTube',
  },
  izin_tidak_lengkap: {
    label: 'Izin tidak lengkap',
    judul: 'Masih ada izin yang belum dicentang',
    isi: 'Centang semua izin yang diminta, lalu ulangi.',
    nada: 'buruk',
    tombol: 'Ulangi',
  },
  tanpa_refresh_token: {
    label: 'Akses tidak lengkap',
    judul: 'Google tidak memberi akses jangka panjang',
    isi: 'Coba sambungkan lagi.',
    nada: 'buruk',
    tombol: 'Ulangi',
  },
  tanpa_kanal: {
    label: 'Akun tanpa kanal',
    judul: 'Akun ini belum punya kanal',
    isi: 'Pilih akun Google yang punya kanal YouTube.',
    nada: 'buruk',
    tombol: 'Pilih akun lain',
  },
  kanal_berbeda: {
    label: 'Kanal berbeda',
    judul: 'Ini bukan kanal yang sebelumnya',
    isi: 'Masuk dengan akun kanal yang lama, atau putuskan kanal lama dulu untuk menggantinya.',
    nada: 'buruk',
    tombol: 'Coba akun lain',
  },
  gagal_google: {
    label: 'Google tidak bisa dihubungi',
    judul: 'Google sedang tidak menjawab',
    isi: 'Tunggu sebentar, lalu ulangi.',
    nada: 'buruk',
    tombol: 'Coba lagi',
  },
  belum_siap: {
    label: 'Belum tersedia',
    judul: 'Sambungan ke Google belum tersedia',
    isi: 'Coba lagi nanti.',
    nada: 'netral',
  },
}

const kanal = useKanalStore()
const akun = useAkunStore()
const route = useRoute()
const router = useRouter()

const hasil = computed(() => {
  const kode = String(route.query.hasil ?? '')
  return Object.hasOwn(HASIL, kode) ? HASIL[kode] : undefined
})

const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu)

const konfirmasi = ref<Kanal>()
const memutus = ref(false)
const galat = ref('')
const belumTercabut = ref(false)

function tanya(item: Kanal) {
  galat.value = ''
  konfirmasi.value = item
}

async function putus(id: string) {
  memutus.value = true
  galat.value = ''
  await kanal.putus(id).then(
    (dicabut) => {
      belumTercabut.value = !dicabut
      konfirmasi.value = undefined
      // Pesan hasil sambungan sudah basi, termasuk bila halaman dimuat ulang.
      return router.replace({ path: '/kanal', query: { tab: 'sambungan' } })
    },
    (e: unknown) => (galat.value = pesanGalat(e)),
  )
  memutus.value = false
}
</script>

<template>
  <div>
    <article v-if="hasil" class="kartu-sambung hasil" :class="hasil.nada" aria-live="polite">
      <span class="mono label">{{ hasil.label }}</span>
      <h2>{{ hasil.judul }}</h2>
      <p>{{ hasil.isi }}</p>
      <div class="tombol-baris">
        <RouterLink v-if="hasil.nada === 'baik' && adaHariIni" to="/" class="btn go"
          >Ke Hari ini</RouterLink
        >
        <a v-else-if="hasil.tombol" class="btn" :href="MULAI">{{ hasil.tombol }}</a>
      </div>
    </article>

    <p v-if="belumTercabut" role="alert">
      Data kanal sudah dihapus, tetapi akses di Google belum tercabut. Cabut sendiri di
      <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener"
        >izin akun Google</a
      >.
    </p>

    <KeadaanMemuat v-if="kanal.keadaan.jenis === 'memuat'">Memuat kanal...</KeadaanMemuat>
    <KotakGagal
      v-else-if="kanal.keadaan.jenis === 'gagal'"
      judul="Kanal gagal dimuat"
      :pesan="kanal.keadaan.pesan"
      @ulang="kanal.muat"
    />
    <template v-else>
      <div class="petak">
        <article v-if="!kanal.keadaan.daftar.length" class="kartu-sambung netral">
          <span class="mono label">Belum tersambung</span>
          <h2>Sambungkan kanalmu</h2>
          <p>
            Belum ada kanal yang tersambung. Aksesnya hanya membaca. Tidak bisa mengunggah,
            mengubah, atau menghapus apa pun.
          </p>
          <div class="tombol-baris">
            <a class="btn go" :href="MULAI">Sambungkan kanal YouTube</a>
          </div>
        </article>

        <article
          v-for="item in kanal.keadaan.daftar"
          :key="item.id"
          class="kartu-sambung"
          :class="item.status === 'aktif' && !item.rekam_gagal ? 'baik' : 'buruk'"
        >
          <span class="mono label">{{ item.status === 'aktif' ? 'Tersambung' : 'Terputus' }}</span>
          <h2>{{ item.judul ?? 'Kanal tanpa judul' }}</h2>
          <template v-if="item.status !== 'aktif'">
            <p v-if="item.status_sebab === 'token_mati'">
              Terputus karena izin dari Google tidak berlaku lagi.
            </p>
            <p v-if="item.dihapus_pada">
              Data kanal dihapus pada {{ waktu(item.dihapus_pada) }} bila tidak disambung lagi.
            </p>
          </template>

          <p>
            <template v-if="item.data_sampai">
              Data sampai tanggal {{ tanggalData(item.data_sampai) }}.
            </template>
            <template v-else-if="item.direkam_pada">Belum ada angka harian dari YouTube.</template>
            <template v-if="item.direkam_pada">
              Terakhir direkam {{ waktu(item.direkam_pada) }}.
            </template>
            <template v-else>Angka kanal belum pernah direkam.</template>
          </p>
          <p v-if="item.rekam_gagal" role="alert">
            Rekaman terakhir gagal. {{ PESAN_REKAM[item.rekam_gagal] }}
          </p>
          <p v-if="item.video_gagal">
            Sebagian data per video gagal diambil pada rekaman terakhir.
          </p>
          <p class="kecil">
            Selama aplikasi Google ini berstatus Testing, sambungan perlu diulang tiap 7 hari.
          </p>

          <div class="tombol-baris">
            <a v-if="item.status !== 'aktif'" class="btn go" :href="MULAI">Sambungkan lagi</a>
            <button type="button" class="btn bahaya" data-aksi="putus" @click="tanya(item)">
              Putuskan kanal
            </button>
          </div>
        </article>
      </div>
      <AsalYoutube v-if="kanal.keadaan.daftar.length" />
      <p class="kecil">Diperiksa {{ waktu(kanal.keadaan.diperiksa) }}.</p>
      <p class="kecil">
        Sambungan kanal tunduk pada <RouterLink to="/privasi">Kebijakan privasi</RouterLink>,
        <RouterLink to="/ketentuan">Ketentuan</RouterLink>, dan
        <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener"
          >Ketentuan Layanan YouTube</a
        >.
      </p>
    </template>

    <DialogBingkai
      v-if="konfirmasi"
      judul="Putuskan kanal?"
      nada="bahaya"
      @tutup="memutus || (konfirmasi = undefined)"
    >
      <p>
        Akses di Google dicabut dan data {{ konfirmasi.judul ?? 'kanal ini' }} dihapus permanen.
        Tidak bisa dibatalkan. Data di YouTube tidak ikut terhapus.
      </p>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <div class="aksi-dialog">
        <button
          type="button"
          class="btn thin"
          data-fokus
          :disabled="memutus"
          @click="konfirmasi = undefined"
        >
          Batal
        </button>
        <button
          type="button"
          class="btn bahaya"
          data-aksi="ya"
          :disabled="memutus"
          @click="putus(konfirmasi.id)"
        >
          Putuskan dan hapus data
        </button>
      </div>
    </DialogBingkai>
  </div>
</template>

<style scoped>
.petak {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 16px;
  align-items: start;
}
.kartu-sambung {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 22px;
  background: var(--paper);
  border-top: 10px solid var(--mut);
  border-radius: var(--sudut-kartu);
  box-shadow: var(--bayang);
  overflow-wrap: anywhere;
}
.kartu-sambung.baik {
  border-top-color: var(--lime);
}
.kartu-sambung.buruk {
  border-top-color: var(--coral);
}
.hasil {
  max-width: 560px;
  margin-bottom: 16px;
}
.kartu-sambung h2,
.kartu-sambung p {
  margin: 0;
}
.label {
  font-size: 12px;
  color: var(--mut);
}
</style>
