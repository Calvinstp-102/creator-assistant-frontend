<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { pesanGalat } from '../../../global/api'
import { type Notifikasi } from '../api'
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import NavHalaman from '../../../global/components/NavHalaman.vue'
import { angka, NAMA_TAHAP, tanggalData, waktuZona } from '../../../global/format'
import { modulAktif, type NamaModul } from '../../../global/app'
import { useAkunStore } from '../../akun/stores/akun'
import { useNotifikasiStore } from '../stores/notifikasi'

const data = useNotifikasiStore()
const akun = useAkunStore()
const galat = ref('')
const mengirim = ref(false)

const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu)

const JENIS: Record<Notifikasi['jenis'], string> = {
  laporan_siap: 'Laporan siap',
  lama_tidak_upload: 'Lama tidak mengunggah',
  kanal_terputus: 'Kanal terputus',
  jadwal_dekat: 'Jadwal dekat',
  tahap_tenggat: 'Tenggat tahap',
  ide_lama: 'Ide lama',
  momen_dekat: 'Momen dekat',
  target_belum: 'Target belum tercapai',
  tonggak_subscriber: 'Tonggak subscriber',
}

/** Tautan hanya ke halaman modul yang aktif. */
const ke = (modul: NamaModul, tujuan: string, tautan: string) =>
  modulAktif(modul) ? { tujuan, tautan } : {}
const keJadwal = () => ke('rencana', '/kalender', 'Lihat jadwal')

/** null berarti episodenya sudah dihapus: jangan menaut ke halaman yang tidak ada. */
const keEpisode = (id: string | null) =>
  id === null || !modulAktif('episode')
    ? keJadwal()
    : { tujuan: `/episode/${id}`, tautan: 'Buka episode' }

function isi(n: Notifikasi): { teks: string; tujuan?: string; tautan?: string } {
  switch (n.jenis) {
    case 'laporan_siap':
      return {
        teks: `Laporan mingguan siap, untuk minggu mulai ${tanggalData(n.data.minggu)}.`,
        tujuan: '/laporan',
        tautan: 'Lihat laporan',
      }
    case 'lama_tidak_upload':
      return {
        teks: `Sudah ${n.data.hari} hari sejak episode terakhir terbit (${tanggalData(n.data.terakhir_terbit)}).`,
        ...keJadwal(),
      }
    case 'kanal_terputus':
      return {
        teks: `Kanal terputus. Datanya dihapus pada ${waktu(n.data.dihapus_pada)} bila tidak disambung lagi.`,
        ...ke('kanal', '/kanal', 'Buka halaman Kanal'),
      }
    case 'jadwal_dekat':
      return {
        teks: `Episode "${n.data.judul}" dijadwalkan ${tanggalData(n.data.jadwal_pada)}. ${
          n.data.sisa_hari === 0
            ? 'Pengingat dibuat pada hari jadwalnya.'
            : `Tinggal ${n.data.sisa_hari} hari saat pengingat dibuat.`
        }`,
        ...keEpisode(n.data.kalender_item_id),
      }
    case 'tahap_tenggat':
      return {
        teks: `Tahap ${NAMA_TAHAP[n.data.tahap]} untuk episode "${n.data.judul}" bertenggat ${tanggalData(n.data.tenggat)}.`,
        ...keEpisode(n.data.kalender_item_id),
      }
    case 'ide_lama':
      return {
        teks: `Ide "${n.data.judul}" sudah ${n.data.hari} hari tidak disentuh.`,
        ...ke('episode', '/ide', 'Buka bank ide'),
      }
    case 'momen_dekat':
      return {
        teks: `${n.data.nama} jatuh pada ${tanggalData(n.data.tanggal)}${
          n.data.perkiraan ? ' (perkiraan)' : ''
        }. ${
          n.data.hari_lagi === 0
            ? 'Pengingat dibuat pada harinya.'
            : `Masih ${n.data.hari_lagi} hari saat pengingat dibuat, bisa jadi bahan episode.`
        }`,
        ...keJadwal(),
      }
    case 'target_belum':
      return {
        teks: `Target ${n.data.periode === 'minggu' ? 'mingguan' : 'bulanan'}: ${angka(n.data.terbit)} dari ${angka(n.data.target)} episode sudah terbit saat pengingat dibuat. Periodenya sampai ${tanggalData(n.data.sampai)}, pelan-pelan saja.`,
        ...keJadwal(),
      }
    case 'tonggak_subscriber':
      return {
        teks: `Selamat! Kanal Anda sudah mencapai ${angka(n.data.jumlah)} subscriber.`,
        ...ke('dashboard', '/', 'Buka Hari ini'),
      }
  }
}

async function tandai(id: string) {
  mengirim.value = true
  galat.value = ''
  await data.tandai(id).catch((e: unknown) => (galat.value = pesanGalat(e)))
  mengirim.value = false
}

onMounted(() => data.keHalaman(1))
</script>

<template>
  <main :aria-busy="data.daftar.memuat">
    <h1>Notifikasi</h1>
    <p v-if="data.daftar.isi && data.daftar.isi.meta.kecukupan !== 'kosong'" class="redup">
      {{ data.belumDibaca }} belum dibaca
    </p>
    <p v-if="galat" role="alert">{{ galat }}</p>
    <KeadaanMemuat v-if="data.daftar.memuat">Memuat notifikasi...</KeadaanMemuat>
    <KotakGagal
      v-if="data.daftar.galat"
      judul="Notifikasi gagal dimuat"
      :pesan="data.daftar.galat"
      @ulang="data.muat"
    />

    <template v-if="data.daftar.isi">
      <KotakKeadaan
        v-if="data.daftar.isi.meta.kecukupan === 'kosong'"
        judul="Belum ada notifikasi."
      >
        <p>Tidak ada yang perlu dikabarkan.</p>
      </KotakKeadaan>
      <template v-else>
        <ul>
          <li
            v-for="n in data.daftar.isi.data.items"
            :key="n.id"
            :class="{ baru: n.dibaca_pada === null }"
          >
            <span class="penanda" aria-hidden="true" />
            <div class="badan">
              <div class="kop">
                <span class="mono redup">{{ JENIS[n.jenis] }} · {{ waktu(n.dibuat_pada) }}</span>
                <span v-if="n.dibaca_pada === null" class="tag lime">Belum dibaca</span>
              </div>
              <p class="teks">{{ isi(n).teks }}</p>
              <AsalYoutube v-if="n.jenis === 'tonggak_subscriber'" />
              <div class="tombol-baris">
                <RouterLink v-if="isi(n).tujuan" :to="isi(n).tujuan!" class="btn thin">{{
                  isi(n).tautan
                }}</RouterLink>
                <button
                  v-if="n.dibaca_pada === null"
                  type="button"
                  class="btn thin"
                  data-aksi="baca"
                  :disabled="mengirim"
                  @click="tandai(n.id)"
                >
                  Tandai dibaca
                </button>
              </div>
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
  </main>
</template>

<style scoped>
main {
  max-width: 860px;
  padding-top: 2.5rem;
}
.redup {
  color: var(--mut);
}
ul {
  list-style: none;
  padding: 0;
  border-top: 2px solid var(--ink);
}
li {
  display: flex;
  gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid var(--hair);
  overflow-wrap: anywhere;
}
.penanda {
  flex: none;
  width: 14px;
  height: 40px;
  border: 2px solid var(--hair);
}
.baru .penanda {
  background: var(--lime);
  border-color: var(--ink);
}
.badan {
  flex: 1;
  min-width: 0;
}
.kop {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  font-size: 12px;
}
.teks {
  font-size: 17px;
}
.baru .teks {
  font-weight: 600;
}
@media (max-width: 700px) {
  main {
    padding-top: 1.5rem;
  }
}
</style>
