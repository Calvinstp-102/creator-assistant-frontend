<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { pesanGalat, type Notifikasi } from '../api/klien'
import NavHalaman from '../components/NavHalaman.vue'
import { angka, NAMA_TAHAP, tanggalData, waktuZona } from '../format'
import { useAkunStore } from '../stores/akun'
import { useNotifikasiStore } from '../stores/notifikasi'

const data = useNotifikasiStore()
const akun = useAkunStore()
const galat = ref('')
const mengirim = ref(false)

const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu)

function isi(n: Notifikasi): { teks: string; tujuan: string; tautan: string } {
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
        tujuan: '/kalender',
        tautan: 'Buka kalender',
      }
    case 'kanal_terputus':
      return {
        teks: `Kanal terputus. Datanya dihapus pada ${waktu(n.data.dihapus_pada)} bila tidak disambung lagi.`,
        tujuan: '/kanal',
        tautan: 'Buka halaman Kanal',
      }
    case 'jadwal_dekat':
      return {
        teks: `Episode "${n.data.judul}" dijadwalkan ${tanggalData(n.data.jadwal_pada)}. ${
          n.data.sisa_hari === 0
            ? 'Pengingat dibuat pada hari jadwalnya.'
            : `Tinggal ${n.data.sisa_hari} hari saat pengingat dibuat.`
        }`,
        tujuan: `/episode/${n.data.kalender_item_id}`,
        tautan: 'Buka episode',
      }
    case 'tahap_tenggat':
      return {
        teks: `Tahap ${NAMA_TAHAP[n.data.tahap]} untuk episode "${n.data.judul}" bertenggat ${tanggalData(n.data.tenggat)}.`,
        tujuan: `/episode/${n.data.kalender_item_id}`,
        tautan: 'Buka episode',
      }
    case 'ide_lama':
      return {
        teks: `Ide "${n.data.judul}" sudah ${n.data.hari} hari tidak disentuh.`,
        tujuan: '/ide',
        tautan: 'Buka bank ide',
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
        tujuan: '/kalender',
        tautan: 'Buka kalender',
      }
    case 'target_belum':
      return {
        teks: `Target ${n.data.periode === 'minggu' ? 'mingguan' : 'bulanan'}: ${angka(n.data.terbit)} dari ${angka(n.data.target)} episode sudah terbit saat pengingat dibuat. Periodenya sampai ${tanggalData(n.data.sampai)}, pelan-pelan saja.`,
        tujuan: '/kalender',
        tautan: 'Buka kalender',
      }
    case 'tonggak_subscriber':
      return {
        teks: `Selamat! Kanal Anda sudah mencapai ${angka(n.data.jumlah)} subscriber.`,
        tujuan: '/',
        tautan: 'Buka Hari ini',
      }
  }
}

async function tandai(id: number) {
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
    <p v-if="galat" role="alert">{{ galat }}</p>
    <p v-if="data.daftar.memuat" role="status">Memuat notifikasi...</p>
    <template v-if="data.daftar.galat">
      <p role="alert">{{ data.daftar.galat }}</p>
      <button type="button" data-aksi="ulang" @click="data.muat">Coba lagi</button>
    </template>

    <template v-if="data.daftar.isi">
      <p v-if="data.daftar.isi.meta.kecukupan === 'kosong'">Belum ada notifikasi.</p>
      <template v-else>
        <p>{{ data.belumDibaca }} belum dibaca.</p>
        <ul class="daftar-kartu">
          <li
            v-for="n in data.daftar.isi.data.items"
            :key="n.id"
            class="kartu"
            :class="{ dibaca: n.dibaca_pada !== null }"
          >
            <p :class="{ baru: n.dibaca_pada === null }">
              <span v-if="n.dibaca_pada === null">Baru: </span>{{ isi(n).teks }}
              <RouterLink :to="isi(n).tujuan">{{ isi(n).tautan }}</RouterLink>
            </p>
            <small>{{ waktu(n.dibuat_pada) }}</small>
            <button
              v-if="n.dibaca_pada === null"
              type="button"
              data-aksi="baca"
              :disabled="mengirim"
              @click="tandai(n.id)"
            >
              Tandai dibaca
            </button>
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
  max-width: 48rem;
}
p {
  margin-top: 0;
}
.baru {
  font-weight: 600;
}
.dibaca {
  border-left-color: var(--garis);
  box-shadow: none;
}
small {
  margin-right: 1rem;
}
</style>
