// Seluruh logika halaman Data. Dipanggil sekali oleh DataView; kartu mengambil hasilnya lewat
// pakaiData() dan tidak memanggil API sendiri, sehingga semua desain memakai permintaan yang sama.
import { computed, inject, onMounted, provide, type InjectionKey } from 'vue'
import { waktuZona } from '../../global/format'
import { useAkunStore } from '../akun/stores/akun'
import { useAngkaKanal } from './useAngkaKanal'
import { useKanalTerpilih } from './useKanalTerpilih'
import { useKotakTanya } from './useKotakTanya'
import { usePekerjaan } from './usePekerjaan'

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
  onMounted(() => Promise.all([muatKanal(), pekerjaan.muatPekerjaan()]))

  return { ...terpilih, ...pekerjaan, ...angkaKanal, ...kotakTanya, waktu, bermasalah, muatKanal }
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
