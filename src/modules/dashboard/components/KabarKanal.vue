<script setup lang="ts">
// Keadaan kanal dan angkanya: memuat, gagal, belum tersambung, terputus, kosong, atau tipis.
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import { PESAN_REKAM } from '../../kanal/kanalTeks'
import { pakaiData } from '../useData'

const { bermasalah, data, dipilih, kanal, muatKanal, ringkasan, waktu } = pakaiData()
</script>

<template>
  <KeadaanMemuat v-if="kanal.keadaan.jenis === 'memuat'">Memuat kanal...</KeadaanMemuat>
  <KotakGagal
    v-else-if="kanal.keadaan.jenis === 'gagal'"
    judul="Kanal gagal dimuat"
    :pesan="kanal.keadaan.pesan"
    aksi="ulang-kanal"
    @ulang="muatKanal"
  />
  <KotakKeadaan v-else-if="!dipilih" judul="Belum ada kanal yang tersambung.">
    <p>Angka, grafik, dan daftar video muncul sesudah kanal tersambung dan direkam.</p>
    <template #aksi>
      <RouterLink to="/kanal?tab=sambungan" class="btn go">Sambungkan kanal</RouterLink>
    </template>
  </KotakKeadaan>
  <section v-else class="kabar" aria-label="Ringkasan" :aria-busy="data.ringkasan.memuat">
    <p v-for="k in bermasalah" :key="k.id" role="alert">
      <template v-if="k.status !== 'aktif'">
        Kanal {{ k.judul ?? 'tanpa judul' }} terputus. Angkanya tidak diperbarui.
        <template v-if="k.dihapus_pada">
          Data akan dihapus pada {{ waktu(k.dihapus_pada) }} bila tidak disambung lagi.
        </template>
      </template>
      <template v-else-if="k.rekam_gagal">
        Rekaman terakhir {{ k.judul ?? 'kanal tanpa judul' }} gagal.
        {{ PESAN_REKAM[k.rekam_gagal] }}
      </template>
      {{ ' ' }}
      <RouterLink to="/kanal?tab=sambungan">Buka Sambungan</RouterLink>
    </p>
    <KeadaanMemuat v-if="data.ringkasan.memuat">Memuat ringkasan...</KeadaanMemuat>
    <KotakGagal
      v-if="data.ringkasan.galat"
      judul="Angka gagal dimuat"
      :pesan="data.ringkasan.galat"
      aksi="ulang-ringkasan"
      @ulang="data.muatRingkasan"
    />
    <template v-if="ringkasan">
      <p v-if="ringkasan.meta.kecukupan === 'kosong'">Belum ada angka harian dari YouTube.</p>
      <p v-else-if="!ringkasan.data.agregat">Angka periode ini belum terambil.</p>
      <p v-if="ringkasan.meta.kecukupan === 'tipis'" role="note">
        Data masih tipis: hari pertama yang punya penayangan lebih baru dari awal periode, jadi
        angka belum mencakup {{ ringkasan.data.periode }} hari penuh.
      </p>
    </template>
  </section>
</template>

<style scoped>
.kabar {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.kabar:empty {
  display: none;
}
.kabar p {
  margin: 0;
}
</style>
