import { computed, ref } from 'vue'
import { type MetaData } from '../../global/api'
import { angka, jamMenit } from '../../global/format'
import { awal, pemuat, type Bagian } from '../../global/pemuat'
import { api as apiDashboard, type Ringkasan } from './api'
import { useKanalTerpilih } from './useKanalTerpilih'

export function useRingkasanKanal() {
  const { kanal, daftar: daftarKanal, dipilih } = useKanalTerpilih()

  // Ringkasan kanal selalu 28 hari, tidak mengikuti pilihan periode di halaman Kanal.
  const ringkasan = ref<Bagian<Ringkasan, MetaData>>(awal())
  const isiRingkasan = pemuat<Ringkasan, MetaData>(ringkasan)
  const muatRingkasan = async () => {
    const id = dipilih.value?.id
    if (id !== undefined) await isiRingkasan.muat(() => apiDashboard.ringkasan(id, 28))
  }
  async function muatKanal() {
    await kanal.muat()
    await muatRingkasan()
  }

  const angkaKanal = computed(() => {
    const isi = ringkasan.value.isi?.data
    return [
      ['penayangan', angka(isi?.agregat?.views)],
      ['waktu tonton', jamMenit(isi?.agregat?.menit_ditonton)],
      ['subscriber didapat', angka(isi?.agregat?.sub_masuk)],
      ['total subscriber', angka(isi?.sub_total?.nilai)],
    ]
  })

  return { kanal, daftarKanal, dipilih, ringkasan, muatRingkasan, muatKanal, angkaKanal }
}
