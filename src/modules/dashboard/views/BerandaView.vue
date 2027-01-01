<script setup lang="ts">
// Beranda: angka ringkas dan pekerjaan hari ini, atau papan widget susunan pengguna.
import { nextTick, ref, watch } from 'vue'
import KeadaanMemuat from '../../../global/components/KeadaanMemuat.vue'
import KotakKeadaan from '../../../global/components/KotakKeadaan.vue'
import { selisihHari } from '../../../global/jadwal'
import { desain } from '../../../global/tema'
import BarisKartu from '../components/BarisKartu.vue'
import KabarKanal from '../components/KabarKanal.vue'
import '../components/kartu/kartu.css'
import KepalaKanal from '../components/KepalaKanal.vue'
import PapanWidget from '../components/PapanWidget.vue'
import PilihKanal from '../components/PilihKanal.vue'
import TambahWidget from '../components/TambahWidget.vue'
import { BERANDA } from '../susunan'
import { useData } from '../useData'

const { adaEpisode, hariIni, siap, susunan, tanggalHari, telat, tujuan } = useData('beranda')

const menambah = ref(false)
// Tombol Atur dan Selesai saling menggantikan; fokus tidak boleh jatuh ke awal halaman.
watch(
  () => susunan.mengatur,
  async (mengatur) => {
    menambah.value = false
    await nextTick()
    document
      .querySelector<HTMLElement>(`[data-aksi="${mengatur ? 'tambah-widget' : 'atur-widget'}"]`)
      ?.focus()
  },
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

    <KepalaKanal judul="Beranda">
      <template v-if="susunan.mengatur">
        <button
          type="button"
          class="btn go"
          data-aksi="tambah-widget"
          :disabled="susunan.menyimpan"
          @click="menambah = true"
        >
          + Tambah widget
        </button>
        <button
          type="button"
          class="btn thin"
          data-aksi="kembalikan-widget"
          :disabled="susunan.menyimpan"
          @click="susunan.kembalikan"
        >
          Kembalikan ke bawaan
        </button>
        <button
          type="button"
          class="btn thin"
          data-aksi="batal-atur"
          :disabled="susunan.menyimpan"
          @click="susunan.batal"
        >
          Batal
        </button>
        <button
          type="button"
          class="btn selesai"
          data-aksi="selesai-atur"
          :aria-busy="susunan.menyimpan"
          @click="susunan.selesai"
        >
          {{ susunan.menyimpan ? 'Menyimpan...' : 'Selesai' }}
        </button>
      </template>
      <template v-else>
        <PilihKanal />
        <button
          v-if="susunan.siap"
          type="button"
          class="btn"
          data-aksi="atur-widget"
          @click="susunan.mulai"
        >
          Atur widget
        </button>
      </template>
    </KepalaKanal>

    <KabarKanal />

    <template v-if="susunan.mengatur">
      <p class="petunjuk">
        Mode atur. Geser kartu, atau pakai tombol panah. Perubahan disimpan untuk akunmu, di semua
        desain, saat kamu menekan Selesai.
      </p>
      <p v-if="susunan.galat" role="alert">
        Susunan belum tersimpan. {{ susunan.galat }} Ubahanmu masih ada di layar; tekan Selesai
        untuk mencoba lagi.
      </p>
    </template>
    <div v-else-if="susunan.bagian.galat" class="gagal-susunan" role="status">
      <p>
        Susunan widgetmu gagal dimuat. {{ susunan.bagian.galat }}
        {{ susunan.daftar ? 'Yang tampil susunan terakhir.' : 'Yang tampil susunan bawaan.' }}
      </p>
      <button type="button" data-aksi="ulang-susunan" @click="susunan.muat">Coba lagi</button>
    </div>

    <KeadaanMemuat v-if="susunan.bagian.memuat && !susunan.bagian.isi">
      Memuat susunan widget...
    </KeadaanMemuat>
    <template v-else-if="susunan.daftar">
      <PapanWidget />
      <KotakKeadaan v-if="!susunan.terlihat.length" judul="Belum ada widget di halaman ini.">
        <p>
          {{
            susunan.mengatur
              ? 'Tekan Tambah widget, atau kembalikan ke bawaan.'
              : 'Tekan Atur widget untuk menambahkannya.'
          }}
        </p>
      </KotakKeadaan>
    </template>
    <BarisKartu v-else :susunan="BERANDA[desain]" />

    <TambahWidget v-if="menambah" @tutup="menambah = false" />
  </main>
</template>

<style scoped>
p {
  margin: 0;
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
.selesai {
  background: var(--ink);
  color: var(--bg);
}
.petunjuk {
  padding: 10px 14px;
  border: 1px dashed var(--mut);
}
.gagal-susunan {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
}
</style>
