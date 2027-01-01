<script setup lang="ts">
// Dialog tambah atau ubah episode. Pasang dengan v-if dan :key agar isiannya selalu baru.
import { ref, watch } from 'vue'
import {
  pesanGalat,
  STATUS_KALENDER,
  type KalenderItem,
  type StatusKalender,
} from '../../../global/api'
import { NAMA_STATUS } from '../../../global/format'
import { useKalenderStore } from '../stores/kalender'
import DialogBingkai from '../../../global/components/DialogBingkai.vue'

const props = defineProps<{
  /** Tanpa item berarti menambah. */
  item?: KalenderItem
  /** Isian awal jadwal saat menambah. */
  tanggal?: string
  /** Membuka item tanpa jadwal untuk diberi tanggal. */
  beriTanggal?: boolean
  /** YYYY-MM-DD di zona pengguna. */
  hariIni: string
}>()
const emit = defineEmits<{ tutup: [] }>()

const data = useKalenderStore()

const isianDari = (item: KalenderItem) => ({
  judul: item.judul,
  jadwal_pada: item.jadwal_pada ?? '',
  status: item.status,
  terbit_pada: item.terbit_pada ?? '',
})
const isianBaru = () => ({
  judul: '',
  jadwal_pada: props.tanggal ?? '',
  // Pengingat hanya untuk yang dijadwalkan; tanggal lampau tidak perlu diingatkan.
  status: (props.tanggal && props.tanggal >= props.hariIni
    ? 'dijadwalkan'
    : 'ide') as StatusKalender,
  terbit_pada: '',
})

/** Nilai server saat form diisi atau terakhir disegarkan. */
let asal = props.item ? isianDari(props.item) : isianBaru()
const form = ref({ ...asal })
if (props.beriTanggal && form.value.status === 'ide') form.value.status = 'dijadwalkan'
const mengirim = ref(false)
const galat = ref('')

// Item diubah dari tempat lain selagi form terbuka: jangan menimpanya dengan nilai lama.
// Status dan tanggal terbit selalu mengikuti server; ketikan judul dan jadwal dipertahankan.
watch(
  () => data.terubah,
  (item) => {
    if (!item || item.id !== props.item?.id) return
    const baru = isianDari(item)
    if (form.value.judul === asal.judul) form.value.judul = baru.judul
    if (form.value.jadwal_pada === asal.jadwal_pada) form.value.jadwal_pada = baru.jadwal_pada
    if (baru.status !== asal.status) form.value.status = baru.status
    if (baru.terbit_pada !== asal.terbit_pada) form.value.terbit_pada = baru.terbit_pada
    asal = baru
  },
)

function tutup() {
  // Selagi dikirim, dialog ditahan agar pesan gagal tidak hilang.
  if (!mengirim.value) emit('tutup')
}

async function simpan() {
  if (mengirim.value) return
  const { judul, jadwal_pada, status, terbit_pada } = form.value
  const isi = {
    judul,
    status,
    jadwal_pada: jadwal_pada || null,
    terbit_pada: status === 'terbit' ? terbit_pada || null : null,
  }
  mengirim.value = true
  galat.value = ''
  try {
    await (props.item ? data.ubah(props.item.id, isi) : data.buat(isi))
    emit('tutup')
  } catch (e) {
    galat.value = pesanGalat(e)
  } finally {
    mengirim.value = false
  }
}
</script>

<template>
  <DialogBingkai :judul="item ? 'Ubah episode' : 'Episode baru'" @tutup="tutup">
    <form class="isian" @submit.prevent="simpan">
      <label class="bidang">
        Judul
        <input
          v-model="form.judul"
          name="judul"
          maxlength="200"
          required
          :data-fokus="beriTanggal ? undefined : ''"
        />
      </label>
      <label class="bidang">
        {{ beriTanggal ? 'Tanggal jadwal' : 'Tanggal jadwal (opsional)' }}
        <input
          v-model="form.jadwal_pada"
          name="jadwal_pada"
          type="date"
          :required="beriTanggal"
          :data-fokus="beriTanggal ? '' : undefined"
        />
      </label>
      <label class="bidang">
        Status
        <select v-model="form.status" name="status">
          <option v-for="s in STATUS_KALENDER" :key="s" :value="s">{{ NAMA_STATUS[s] }}</option>
        </select>
      </label>
      <label v-if="form.status === 'terbit'" class="bidang">
        Tanggal terbit (kosong berarti hari ini)
        <input v-model="form.terbit_pada" name="terbit_pada" type="date" :max="hariIni" />
      </label>
      <p v-if="galat" role="alert">{{ galat }}</p>
      <div class="aksi-dialog">
        <button
          type="button"
          class="btn thin"
          data-aksi="batal-ubah"
          :disabled="mengirim"
          @click="tutup"
        >
          Batal
        </button>
        <button type="submit" class="btn" :disabled="mengirim">
          {{ item ? 'Simpan' : 'Tambah' }}
        </button>
      </div>
    </form>
  </DialogBingkai>
</template>
