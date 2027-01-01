<script setup lang="ts">
// Halaman Data: kepala, keadaan kanal, lalu kartu yang susunannya mengikuti desain.
import { computed, type Component } from 'vue'
import AsalYoutube from '../../../global/components/AsalYoutube.vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakGagal from '../../../global/components/KotakGagal.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import { PERIODE } from '../../../global/api'
import { tanggalData } from '../../../global/format'
import { selisihHari } from '../../../global/jadwal'
import { desain } from '../../../global/tema'
import TabKanal from '../../kanal/components/TabKanal.vue'
import { PESAN_REKAM } from '../../kanal/kanalTeks'
import KartuAngka from '../components/kartu/KartuAngka.vue'
import KartuGrafik from '../components/kartu/KartuGrafik.vue'
import KartuHariIni from '../components/kartu/KartuHariIni.vue'
import KartuPita from '../components/kartu/KartuPita.vue'
import KartuTanya from '../components/kartu/KartuTanya.vue'
import KartuTarget from '../components/kartu/KartuTarget.vue'
import KartuVideo from '../components/kartu/KartuVideo.vue'
import '../components/kartu/kartu.css'
import { SUSUNAN, type NamaKartu } from '../susunan'
import { useData } from '../useData'

const {
  adaEpisode,
  adaRencana,
  adaTanya,
  bermasalah,
  daftar,
  data,
  dipilih,
  grafik,
  hariIni,
  jadwal,
  kanal,
  muatKanal,
  ringkasan,
  siap,
  tanggalHari,
  telat,
  tujuan,
  waktu,
} = useData()

const KARTU: Record<NamaKartu, Component> = {
  pv: KartuAngka,
  wt: KartuAngka,
  sd: KartuAngka,
  ts: KartuAngka,
  cpv: KartuGrafik,
  cwt: KartuGrafik,
  video: KartuVideo,
  hari: KartuHariIni,
  target: KartuTarget,
  tanya: KartuTanya,
  pita: KartuPita,
}
/** Kartu yang komponennya dipakai untuk lebih dari satu jenis. */
const BERJENIS: readonly NamaKartu[] = ['pv', 'wt', 'sd', 'ts', 'cpv', 'cwt']

const adaAngka = computed(
  () => !!dipilih.value && !!ringkasan.value && ringkasan.value.meta.kecukupan !== 'kosong',
)
/** Kartu modul yang mati atau yang datanya belum ada tidak dipasang. */
const tampil = computed<Record<NamaKartu, boolean>>(() => ({
  pv: adaAngka.value,
  wt: adaAngka.value,
  sd: adaAngka.value,
  ts: adaAngka.value && !!ringkasan.value?.data.sub_total,
  cpv: adaAngka.value && !!grafik.value,
  cwt: adaAngka.value && !!grafik.value,
  video: !!dipilih.value,
  hari: adaRencana,
  target: adaRencana && !!jadwal.value.isi,
  tanya: adaTanya,
  pita: adaRencana && siap.value,
}))

/** Kunci dari susunan asli, supaya kartu tidak dipasang ulang saat tetangganya muncul. */
const baris = computed(() =>
  SUSUNAN[desain.value]
    .map((kolom) => ({
      kunci: kolom.flatMap((k) => k.isi).join('-'),
      kolom: kolom
        .map((k) => ({ ...k, kunci: k.isi.join('-'), isi: k.isi.filter((n) => tampil.value[n]) }))
        .filter((k) => k.isi.length),
    }))
    .filter((b) => b.kolom.length),
)
</script>

<template>
  <main class="halaman-data">
    <aside v-if="siap && telat[0]" class="tenggat" aria-label="Peringatan tenggat">
      <span>
        <b>
          {{ telat[0].t.nama }} “{{ telat[0].s.item.judul }}” telat
          {{ selisihHari(telat[0].t.tanggal, hariIni) }} hari.
        </b>
        Tenggatnya {{ tanggalHari(telat[0].t.tanggal) }}.
      </span>
      <RouterLink :to="tujuan(telat[0].s.item.id)" class="btn thin">
        {{ adaEpisode ? 'Buka episode' : 'Buka Jadwal' }}
      </RouterLink>
    </aside>

    <div class="kepala-data">
      <div>
        <h1>{{ dipilih ? `Kanalmu, ${data.periode} hari` : 'Data' }}</h1>
        <p v-if="dipilih" class="redup">
          {{ dipilih.judul ?? 'Kanal tanpa judul' }} ·
          <template v-if="ringkasan?.meta.data_sampai">
            {{ ringkasan.data.periode }} hari, data sampai tanggal
            {{ tanggalData(ringkasan.meta.data_sampai) }}.
          </template>
          <template v-else-if="dipilih.data_sampai">
            Data sampai tanggal {{ tanggalData(dipilih.data_sampai) }}.
          </template>
          {{ ' ' }}
          <template v-if="dipilih.direkam_pada">
            Terakhir direkam {{ waktu(dipilih.direkam_pada) }}.
          </template>
          <template v-else>Angka kanal belum pernah direkam.</template>
        </p>
        <AsalYoutube v-if="dipilih" />
      </div>
      <div v-if="dipilih" class="atur">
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

    <TabKanal kini="angka" class="tab-data" />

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

    <div v-for="b in baris" :key="b.kunci" class="baris-kartu">
      <div v-for="k in b.kolom" :key="k.kunci" class="kolom-kartu" :style="{ '--l': k.lebar }">
        <component
          :is="KARTU[n]"
          v-for="n in k.isi"
          :key="n"
          :data-kartu="n"
          v-bind="BERJENIS.includes(n) ? { jenis: n } : {}"
        />
      </div>
    </div>
  </main>
</template>

<style scoped>
.halaman-data {
  display: flex;
  flex-direction: column;
  gap: 22px;
  max-width: 1280px;
  padding: 28px 40px 44px;
}
h1,
p {
  margin: 0;
}
.redup {
  color: var(--mut);
}
.tenggat {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  padding: 10px 14px;
  background: var(--paper);
  border-left: 5px solid var(--late);
  border-radius: var(--sudut-kartu);
  overflow-wrap: anywhere;
}
.tenggat b {
  color: var(--late);
}
.kepala-data {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}
.kepala-data > :first-child {
  min-width: 0;
  overflow-wrap: anywhere;
}
.atur {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.tab-data {
  align-self: flex-start;
  margin: 0;
}
.kabar {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.kabar:empty {
  display: none;
}
@media (max-width: 700px) {
  .halaman-data {
    gap: 16px;
    padding: 18px 14px 24px;
  }
}
</style>
