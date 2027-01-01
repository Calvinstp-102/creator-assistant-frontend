<script setup lang="ts">
// Pengaturan > Modul: nyala atau mati untuk akun sendiri, langsung tersimpan.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { pesanGalat } from '../../../global/api'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import { modulBerhalaman } from '../../../global/menu'
import type { ModulSaya } from '../../../global/modulApi'
import { useModulStore } from '../../../global/stores/modul'

const modul = useModulStore()
const router = useRouter()
const mengirim = ref(false)
const galat = ref('')
const kabar = ref('')

const semua = computed(() => modul.isi?.modul ?? [])
/** Modul tanpa halaman tidak berpengaruh apa pun bagi pengguna. */
const daftar = computed(() => semua.value.filter((m) => modulBerhalaman(router, m.kode)))
const nama = (kode: string) => semua.value.find((m) => m.kode === kode)?.nama ?? kode

function keterangan(m: ModulSaya): string {
  if (m.wajib) return 'Selalu menyala.'
  if (!m.aktif_semua) return 'Sedang dimatikan pengelola untuk semua akun.'
  if (m.butuh && m.aktif_saya && !m.nyala)
    return `Belum jalan karena modul ${nama(m.butuh)} sedang mati.`
  return m.butuh ? `Butuh modul ${nama(m.butuh)}.` : ''
}

async function atur(m: ModulSaya, peristiwa: Event) {
  const kotak = peristiwa.target as HTMLInputElement
  const aktif = kotak.checked
  // Posisi sakelar mengikuti jawaban server, bukan kliknya.
  kotak.checked = m.aktif_saya
  if (mengirim.value) return
  mengirim.value = true
  galat.value = ''
  kabar.value = ''
  await modul.atur(m.id, aktif).then(
    () => (kabar.value = `Modul ${m.nama} ${aktif ? 'dinyalakan' : 'dimatikan'}.`),
    (e: unknown) => (galat.value = `Modul ${m.nama} belum diubah. ${pesanGalat(e)}`),
  )
  mengirim.value = false
}
</script>

<template>
  <section class="bagian" aria-labelledby="judul-modul" data-bagian="modul" :aria-busy="mengirim">
    <h2 id="judul-modul">Modul</h2>
    <div class="isian">
      <p>
        Matikan yang tidak kamu pakai: menu, halaman, dan emailnya hilang untuk akunmu saja.
        Mematikan modul tidak menghapus data; semuanya kembali saat dinyalakan lagi.
      </p>
      <KeadaanMemuat v-if="modul.memuat">Memuat modul...</KeadaanMemuat>
      <KotakGagal
        v-else-if="modul.galat"
        judul="Modul gagal dimuat"
        :pesan="modul.galat"
        aksi="ulang-modul"
        @ulang="modul.muat"
      />
      <label v-for="m in daftar" :key="m.id" class="sakelar">
        <span>
          <b>{{ m.nama }}</b>
          <small v-if="keterangan(m)">{{ keterangan(m) }}</small>
        </span>
        <span class="keadaan-sakelar" aria-hidden="true">{{ m.nyala ? 'Nyala' : 'Mati' }}</span>
        <input
          type="checkbox"
          role="switch"
          :name="`modul_${m.kode}`"
          :checked="m.wajib || m.aktif_saya"
          :disabled="m.wajib || !m.aktif_semua"
          @change="atur(m, $event)"
        />
      </label>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <p v-if="kabar" role="status">{{ kabar }}</p>
      <RouterLink v-if="modul.pengelola" to="/pengaturan/kelola" class="btn">
        Kelola modul dan menu
      </RouterLink>
    </div>
  </section>
</template>

<style scoped src="./sakelar.css"></style>
<style scoped>
.sakelar input:disabled {
  opacity: 0.5;
  cursor: default;
}
.btn {
  margin-top: 0.5rem;
}
</style>
