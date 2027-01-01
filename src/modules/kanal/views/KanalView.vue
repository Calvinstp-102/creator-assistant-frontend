<script setup lang="ts">
// Kepala dan tab halaman Kanal; isi tiap tab ada di komponennya.
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { PERIODE } from '../../../global/api'
import AngkaKanal from '../../dashboard/components/AngkaKanal.vue'
import LaporanMingguan from '../../laporan/components/LaporanMingguan.vue'
import SambunganKanal from '../components/SambunganKanal.vue'
import { tanggalData, waktuZona } from '../../../global/format'
import { PESAN_REKAM } from '../kanalTeks'
import { modulAktif } from '../../../global/app'
import { useAkunStore } from '../../akun/stores/akun'
import { useDashboardStore } from '../../dashboard/stores/dashboard'
import { useKanalStore } from '../stores/kanal'

// Tab Angka milik modul Dashboard, Laporan milik modul Laporan.
const adaAngka = modulAktif('dashboard')
const TAB = (
  [
    ['angka', 'Angka', adaAngka],
    ['laporan', 'Laporan mingguan', modulAktif('laporan')],
    ['sambungan', 'Sambungan', true],
  ] as const
).filter(([, , aktif]) => aktif)

const kanal = useKanalStore()
const akun = useAkunStore()
const data = useDashboardStore()
const route = useRoute()

const daftar = computed(() => (kanal.keadaan.jenis === 'berhasil' ? kanal.keadaan.daftar : []))
const dipilih = computed(() => daftar.value.find((k) => k.id === data.kanalId) ?? daftar.value[0])

// Tanpa ?tab: hasil izin Google dan akun tanpa kanal langsung ke Sambungan.
const tab = computed(() => {
  const diminta = TAB.find(([kunci]) => kunci === route.query.tab)?.[0]
  if (diminta) return diminta
  const kosong = kanal.keadaan.jenis === 'berhasil' && kanal.keadaan.daftar.length === 0
  return route.query.hasil || kosong || !adaAngka ? 'sambungan' : 'angka'
})

const judul = computed(() => {
  if (tab.value === 'laporan') return 'Laporan mingguan'
  if (tab.value === 'sambungan') return 'Sambungan kanal'
  return dipilih.value ? (dipilih.value.judul ?? 'Kanal tanpa judul') : 'Kanal YouTube'
})

const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu)
const bermasalah = computed(() => daftar.value.filter((k) => k.status !== 'aktif' || k.rekam_gagal))

onMounted(kanal.muat)
</script>

<template>
  <main>
    <div class="kepala">
      <div>
        <h1>{{ judul }}</h1>
        <p v-if="tab === 'laporan'" class="redup">
          Dikirim juga lewat email bila diaktifkan di
          <RouterLink to="/pengaturan">Pengaturan</RouterLink>.
        </p>
        <p v-else-if="tab === 'sambungan'" class="redup">Semua keadaan sambungan YouTube.</p>
        <p v-else-if="dipilih" class="redup">
          <template v-if="dipilih.data_sampai">
            Data sampai tanggal {{ tanggalData(dipilih.data_sampai) }}.
          </template>
          <template v-else-if="dipilih.direkam_pada">Belum ada angka harian dari YouTube.</template>
          <template v-if="dipilih.direkam_pada">
            Terakhir direkam {{ waktu(dipilih.direkam_pada) }}.
          </template>
          <template v-else>Angka kanal belum pernah direkam.</template>
        </p>
      </div>
      <div v-if="tab === 'angka' && dipilih" class="atur">
        <label v-if="daftar.length > 1">
          Kanal
          <select
            name="kanal"
            :value="dipilih.id"
            @change="data.buka(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="k in daftar" :key="k.id" :value="k.id">
              {{ k.judul ?? 'Kanal tanpa judul' }}
            </option>
          </select>
        </label>
        <div class="seg" role="group" aria-label="Periode">
          <button
            v-for="p in PERIODE"
            :key="p"
            type="button"
            :data-periode="p"
            :aria-pressed="data.periode === p"
            @click="data.pilihPeriode(p)"
          >
            {{ p }} hari
          </button>
        </div>
      </div>
    </div>

    <nav class="tab-kanal" aria-label="Bagian kanal">
      <RouterLink
        v-for="[kunci, nama] in TAB"
        :key="kunci"
        v-slot="{ href, navigate }"
        :to="{ path: '/kanal', query: { tab: kunci } }"
        custom
      >
        <a :href="href" :aria-current="tab === kunci ? 'page' : undefined" @click="navigate">
          {{ nama }}
        </a>
      </RouterLink>
    </nav>

    <LaporanMingguan v-if="tab === 'laporan'" />
    <SambunganKanal v-else-if="tab === 'sambungan'" />
    <template v-else>
      <p v-if="kanal.keadaan.jenis === 'memuat'" role="status">Memuat kanal...</p>
      <template v-else-if="kanal.keadaan.jenis === 'gagal'">
        <p role="alert">{{ kanal.keadaan.pesan }}</p>
        <button type="button" @click="kanal.muat">Coba lagi</button>
      </template>
      <p v-else-if="!daftar.length">
        Belum ada kanal yang tersambung.
        <RouterLink :to="{ path: '/kanal', query: { tab: 'sambungan' } }">
          Sambungkan kanal
        </RouterLink>
      </p>
      <template v-else>
        <p v-for="k in bermasalah" :key="k.id" role="alert">
          <template v-if="k.status !== 'aktif'">
            {{ k.judul ?? 'Kanal tanpa judul' }} terputus.
            <template v-if="k.dihapus_pada">
              Data akan dihapus pada {{ waktu(k.dihapus_pada) }} bila tidak disambung lagi.
            </template>
          </template>
          <template v-else-if="k.rekam_gagal">
            Rekaman terakhir {{ k.judul ?? 'kanal tanpa judul' }} gagal.
            {{ PESAN_REKAM[k.rekam_gagal] }}
          </template>
          <RouterLink :to="{ path: '/kanal', query: { tab: 'sambungan' } }">
            Buka Sambungan
          </RouterLink>
        </p>
        <AngkaKanal />
      </template>
    </template>
  </main>
</template>

<style scoped>
@media (min-width: 1101px) {
  main {
    padding: 40px 56px;
  }
}
.redup {
  color: var(--mut);
}
.atur {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.tab-kanal {
  display: flex;
  flex-wrap: wrap;
  border-bottom: 2px solid var(--ink);
  margin-bottom: 1.25rem;
}
.tab-kanal a {
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 0 18px;
  text-decoration: none;
}
.tab-kanal a[aria-current] {
  background: var(--ink);
  color: var(--bg);
  font-weight: 800;
}
@media (max-width: 700px) {
  .tab-kanal a {
    padding: 0 12px;
  }
}
</style>
