// Seluruh logika halaman Data. Dipanggil sekali oleh DataView; kartu mengambil hasilnya lewat
// pakaiData() dan tidak memanggil API sendiri, sehingga semua desain memakai permintaan yang sama.
import { computed, inject, onMounted, provide, ref, watch, type InjectionKey } from 'vue'
import { waktuZona } from '../../global/format'
import { useAkunStore } from '../akun/stores/akun'
import type { Widget, WidgetBuatan } from './api'
import { useSusunanStore } from './stores/susunan'
import { useAngkaKanal } from './useAngkaKanal'
import { useKanalTerpilih } from './useKanalTerpilih'
import { useKotakTanya } from './useKotakTanya'
import { usePekerjaan } from './usePekerjaan'
import { modulnyaAktif } from './widget'

function rakit() {
  const akun = useAkunStore()
  const terpilih = useKanalTerpilih()
  const pekerjaan = usePekerjaan()
  const angkaKanal = useAngkaKanal()
  const kotakTanya = useKotakTanya()

  const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu)
  const bermasalah = computed(() =>
    terpilih.daftar.value.filter((k) => k.status !== 'aktif' || k.rekam_gagal),
  )

  async function muatKanal() {
    await terpilih.kanal.muat()
    angkaKanal.buka()
  }

  const susunan = useSusunanStore()
  /** Widget yang sedang dirancang di dialog Tambah. */
  const pratinjau = ref<WidgetBuatan | null>(null)

  const { dipilih } = terpilih
  const { data, grafik, ringkasan } = angkaKanal
  const adaAngka = computed(
    () => !!dipilih.value && !!ringkasan.value && ringkasan.value.meta.kecukupan !== 'kosong',
  )
  const adaGrafik = computed(() => adaAngka.value && !!grafik.value)
  /** Kartu modul yang mati atau yang datanya belum ada tidak dipasang. */
  const siapTampil = computed<Record<Widget['jenis'], boolean>>(() => ({
    pv: adaAngka.value,
    wt: adaAngka.value,
    sd: adaAngka.value,
    ts: adaAngka.value && !!ringkasan.value?.data.sub_total,
    cpv: adaGrafik.value,
    cwt: adaGrafik.value,
    subhari: adaGrafik.value,
    video: !!dipilih.value,
    hari: true,
    target: !!pekerjaan.jadwal.value.isi,
    tanya: true,
    pita: pekerjaan.siap.value,
    buatan: !!dipilih.value,
  }))
  const tampil = (jenis: Widget['jenis']) => modulnyaAktif(jenis) && siapTampil.value[jenis]

  // Widget tidak memanggil API sendiri: rentang yang belum ada diambil di sini, sekali per rentang.
  const rentangKurang = computed(() => {
    if (!data.kanalId) return []
    const dipakai = [...(susunan.daftar ?? []), ...(pratinjau.value ? [pratinjau.value] : [])]
    const rentang = new Set(dipakai.flatMap((w) => (w.jenis === 'buatan' ? [w.rentang] : [])))
    return [...rentang].filter((r) => r !== data.periode && !data.rentang[r])
  })
  watch(rentangKurang, (kurang) => kurang.forEach((r) => void data.muatRentang(r)), {
    immediate: true,
  })

  onMounted(() => Promise.all([muatKanal(), pekerjaan.muatPekerjaan(), susunan.muat()]))

  return {
    ...terpilih,
    ...pekerjaan,
    ...angkaKanal,
    ...kotakTanya,
    waktu,
    bermasalah,
    muatKanal,
    susunan,
    pratinjau,
    tampil,
  }
}

const KUNCI: InjectionKey<ReturnType<typeof rakit>> = Symbol('halaman data')

export function useData() {
  const isi = rakit()
  provide(KUNCI, isi)
  return isi
}

/** Untuk kartu di dalam DataView. */
export function pakaiData() {
  const isi = inject(KUNCI)
  if (!isi) throw new Error('Kartu halaman Data harus dipasang di dalam DataView.')
  return isi
}
