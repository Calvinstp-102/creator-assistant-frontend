<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pesanGalat, type SebabRekam } from '../api/klien'
import AngkaKanal from '../components/AngkaKanal.vue'
import { useAkunStore } from '../stores/akun'
import { useKanalStore } from '../stores/kanal'

const PESAN_HASIL: Record<string, string> = {
  tersambung: 'Kanal tersambung.',
  ditolak_pengguna: 'Anda membatalkan pemberian izin.',
  state_tidak_sah: 'Permintaan sambungan sudah tidak berlaku. Coba sambungkan lagi.',
  izin_tidak_lengkap: 'Izin belum lengkap. Coba lagi dan centang semua izin yang diminta.',
  tanpa_refresh_token: 'Google tidak memberi akses jangka panjang. Coba sambungkan lagi.',
  tanpa_kanal: 'Akun Google ini tidak punya kanal YouTube.',
  kanal_berbeda: 'Kanal yang dipilih berbeda. Putuskan kanal lama dulu untuk menggantinya.',
  gagal_google: 'Google tidak dapat dihubungi. Coba lagi nanti.',
  belum_siap: 'Sambungan ke Google belum tersedia. Coba lagi nanti.',
}

const PESAN_REKAM: Record<SebabRekam, string> = {
  gagal_google: 'Google tidak dapat dihubungi.',
  kuota_google: 'Jatah permintaan ke Google sedang habis.',
  ditolak_google: 'Google menolak permintaan.',
  galat_lain: 'Terjadi kesalahan di aplikasi.',
}

const kanal = useKanalStore()
const akun = useAkunStore()
const route = useRoute()
const router = useRouter()
const pesanHasil = computed(() => {
  const hasil = String(route.query.hasil ?? '')
  return Object.hasOwn(PESAN_HASIL, hasil) ? PESAN_HASIL[hasil] : ''
})

const konfirmasi = ref<number>()
const memutus = ref(false)
const galat = ref('')
const belumTercabut = ref(false)

const waktu = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: akun.pengguna?.zona_waktu ?? 'Asia/Jakarta',
  })

// Tanggal data tidak digeser ke zona pengguna.
const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { dateStyle: 'long', timeZone: 'UTC' })

async function putus(id: number) {
  memutus.value = true
  galat.value = ''
  await kanal.putus(id).then(
    (dicabut) => {
      belumTercabut.value = !dicabut
      konfirmasi.value = undefined
      // Pesan hasil sambungan sudah basi, termasuk bila halaman dimuat ulang.
      return router.replace('/kanal')
    },
    (e: unknown) => (galat.value = pesanGalat(e)),
  )
  memutus.value = false
}

onMounted(kanal.muat)
</script>

<template>
  <main>
    <h1>Kanal YouTube</h1>
    <nav class="tautan-lain" aria-label="Terkait">
      <RouterLink to="/laporan">Laporan mingguan</RouterLink>
      <RouterLink to="/rencana">Rencana minggu ini</RouterLink>
    </nav>
    <p v-if="pesanHasil" role="status">{{ pesanHasil }}</p>
    <p v-if="belumTercabut" role="alert">
      Data kanal sudah dihapus, tetapi akses di Google belum tercabut. Cabut sendiri di
      <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener"
        >izin akun Google</a
      >.
    </p>
    <p v-if="galat" role="alert">{{ galat }}</p>

    <p v-if="kanal.keadaan.jenis === 'memuat'" role="status">Memuat kanal...</p>
    <template v-else-if="kanal.keadaan.jenis === 'gagal'">
      <p role="alert">{{ kanal.keadaan.pesan }}</p>
      <button type="button" @click="kanal.muat">Coba lagi</button>
    </template>
    <template v-else>
      <template v-if="kanal.keadaan.daftar.length === 0">
        <p>Belum ada kanal yang tersambung. Akses yang diminta hanya untuk membaca.</p>
        <a class="tombol" href="/api/kanal/oauth/mulai">Sambungkan kanal YouTube</a>
      </template>

      <AngkaKanal v-if="kanal.keadaan.daftar.length" />

      <section
        v-for="item in kanal.keadaan.daftar"
        :key="item.id"
        class="kartu"
        :class="{ lewat: item.status !== 'aktif' }"
      >
        <h2>{{ item.judul ?? 'Kanal tanpa judul' }}</h2>
        <p v-if="item.status === 'aktif'">Status: tersambung.</p>
        <template v-else>
          <p>
            Status: terputus<span v-if="item.status_sebab === 'token_mati'">
              karena izin dari Google tidak berlaku lagi</span
            >.
          </p>
          <p v-if="item.dihapus_pada">
            Data kanal dihapus pada {{ waktu(item.dihapus_pada) }} bila tidak disambung lagi.
          </p>
          <p>Selama aplikasi Google ini berstatus Testing, sambungan perlu diulang tiap 7 hari.</p>
          <p><a class="tombol" href="/api/kanal/oauth/mulai">Sambungkan lagi</a></p>
        </template>

        <p v-if="item.data_sampai">Data sampai tanggal {{ tanggal(item.data_sampai) }}.</p>
        <p v-else-if="item.direkam_pada">Belum ada angka harian dari YouTube.</p>
        <p v-if="item.direkam_pada">Terakhir direkam {{ waktu(item.direkam_pada) }}.</p>
        <p v-else>Angka kanal belum pernah direkam.</p>
        <p v-if="item.rekam_gagal" role="alert">
          Rekaman terakhir gagal. {{ PESAN_REKAM[item.rekam_gagal] }}
        </p>
        <p v-if="item.video_gagal">Sebagian data per video gagal diambil pada rekaman terakhir.</p>

        <div v-if="konfirmasi === item.id" class="konfirmasi">
          <p>Akses di Google dicabut dan data kanal dihapus. Tidak bisa dibatalkan.</p>
          <button
            type="button"
            class="bahaya"
            data-aksi="ya"
            :disabled="memutus"
            @click="putus(item.id)"
          >
            Ya, putuskan dan hapus data
          </button>
          <button type="button" :disabled="memutus" @click="konfirmasi = undefined">Batal</button>
        </div>
        <button v-else type="button" class="bahaya" data-aksi="putus" @click="konfirmasi = item.id">
          Putuskan kanal
        </button>
      </section>

      <p>
        <small>Diperiksa {{ waktu(kanal.keadaan.diperiksa) }}.</small>
      </p>
    </template>
  </main>
</template>

<style scoped>
.kartu {
  max-width: 48rem;
}
.lewat {
  border-left-color: var(--merah);
}
.konfirmasi button {
  margin-right: 0.5rem;
}
</style>
