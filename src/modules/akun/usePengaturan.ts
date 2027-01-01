import { computed, onMounted, ref, watch } from 'vue'
import { pesanGalat } from '../../global/api'
import { modulAktif } from '../../global/app'
import { type Pengaturan } from './api'
import { usePengaturanStore } from './stores/pengaturan'

export const PERIODE = [
  ['minggu', 'Per minggu'],
  ['bulan', 'Per bulan'],
] as const

export function usePengaturan() {
  // Isian milik modul yang mati disembunyikan; nilainya tetap ikut terkirim saat Simpan.
  // Dihitung ulang: modulnya bisa dinyalakan atau dimatikan di halaman yang sama.
  const adaLaporan = computed(() => modulAktif('laporan'))
  /** Pengingat, target, dan momen dikerjakan modul Rencana. */
  const adaRencana = computed(() => modulAktif('rencana'))

  const SAKELAR = computed(() =>
    (
      [
        ['email_laporan', 'Email laporan mingguan', '', adaLaporan.value],
        [
          'email_pengingat',
          'Email pengingat harian',
          'Jadwal, persiapan, ide, momen, target, tonggak',
          adaRencana.value,
        ],
        ['email_kanal_terputus', 'Email bila kanal terputus', '', true],
      ] as const
    ).filter(([, , , aktif]) => aktif),
  )

  const toko = usePengaturanStore()
  const form = ref<Pengaturan>()
  const mengirim = ref(false)
  const tersimpan = ref(false)
  const galat = ref('')

  watch(
    () => toko.data.isi,
    (isi) => (form.value = isi ? { ...isi.data } : undefined),
  )

  function pakaiTarget(isi: Pengaturan, peristiwa: Event) {
    isi.target_jumlah = (peristiwa.target as HTMLInputElement).checked ? 1 : null
  }

  function pilihPeriode(isi: Pengaturan, periode: Pengaturan['target_periode']) {
    isi.target_periode = periode
    tersimpan.value = false
  }

  async function simpan(isi: Pengaturan) {
    mengirim.value = true
    tersimpan.value = false
    galat.value = ''
    // Isian angka yang dikosongkan bernilai '', sedangkan kontrak memakai null (target mati).
    const target_jumlah = typeof isi.target_jumlah === 'number' ? isi.target_jumlah : null
    await toko.simpan({ ...isi, target_jumlah }).then(
      () => (tersimpan.value = true),
      (e: unknown) => (galat.value = pesanGalat(e)),
    )
    mengirim.value = false
  }

  onMounted(toko.buka)

  return {
    adaLaporan,
    adaRencana,
    SAKELAR,
    toko,
    form,
    mengirim,
    tersimpan,
    galat,
    pakaiTarget,
    pilihPeriode,
    simpan,
  }
}
