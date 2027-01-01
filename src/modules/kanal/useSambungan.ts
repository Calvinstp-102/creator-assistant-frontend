import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pesanGalat } from '../../global/api'
import { modulAktif } from '../../global/app'
import { waktuZona } from '../../global/format'
import { useAkunStore } from '../akun/stores/akun'
import { type Kanal } from './api'
import { useKanalStore } from './stores/kanal'

export const MULAI = '/api/kanal/oauth/mulai'

interface Hasil {
  label: string
  judul: string
  isi: string
  nada: 'baik' | 'netral' | 'buruk'
  tombol?: string
}

const HASIL: Record<string, Hasil> = {
  tersambung: {
    label: 'Berhasil',
    judul: 'Kanal tersambung',
    isi: 'Angka muncul sesudah perekaman berikutnya.',
    nada: 'baik',
  },
  ditolak_pengguna: {
    label: 'Dibatalkan',
    judul: 'Izin dibatalkan',
    isi: 'Anda membatalkan pemberian izin. Belum ada yang berubah.',
    nada: 'netral',
    tombol: 'Sambungkan kanal YouTube',
  },
  state_tidak_sah: {
    label: 'Permintaan kedaluwarsa',
    judul: 'Permintaan sambungan sudah tidak berlaku',
    isi: 'Coba sambungkan lagi.',
    nada: 'netral',
    tombol: 'Sambungkan kanal YouTube',
  },
  izin_tidak_lengkap: {
    label: 'Izin tidak lengkap',
    judul: 'Masih ada izin yang belum dicentang',
    isi: 'Centang semua izin yang diminta, lalu ulangi.',
    nada: 'buruk',
    tombol: 'Ulangi',
  },
  tanpa_refresh_token: {
    label: 'Akses tidak lengkap',
    judul: 'Google tidak memberi akses jangka panjang',
    isi: 'Coba sambungkan lagi.',
    nada: 'buruk',
    tombol: 'Ulangi',
  },
  tanpa_kanal: {
    label: 'Akun tanpa kanal',
    judul: 'Akun ini belum punya kanal',
    isi: 'Pilih akun Google yang punya kanal YouTube.',
    nada: 'buruk',
    tombol: 'Pilih akun lain',
  },
  kanal_berbeda: {
    label: 'Kanal berbeda',
    judul: 'Ini bukan kanal yang sebelumnya',
    isi: 'Masuk dengan akun kanal yang lama, atau putuskan kanal lama dulu untuk menggantinya.',
    nada: 'buruk',
    tombol: 'Coba akun lain',
  },
  gagal_google: {
    label: 'Google tidak bisa dihubungi',
    judul: 'Google sedang tidak menjawab',
    isi: 'Tunggu sebentar, lalu ulangi.',
    nada: 'buruk',
    tombol: 'Coba lagi',
  },
  belum_siap: {
    label: 'Belum tersedia',
    judul: 'Sambungan ke Google belum tersedia',
    isi: 'Coba lagi nanti.',
    nada: 'netral',
  },
}

export function useSambungan() {
  const kanal = useKanalStore()
  const akun = useAkunStore()
  const route = useRoute()
  const router = useRouter()
  const adaHariIni = modulAktif('dashboard')

  const hasil = computed(() => {
    const kode = String(route.query.hasil ?? '')
    return Object.hasOwn(HASIL, kode) ? HASIL[kode] : undefined
  })

  const waktu = (iso: string) => waktuZona(iso, akun.pengguna?.zona_waktu)

  const konfirmasi = ref<Kanal>()
  const memutus = ref(false)
  const galat = ref('')
  const belumTercabut = ref(false)

  function tanya(item: Kanal) {
    galat.value = ''
    konfirmasi.value = item
  }

  async function putus(id: string) {
    memutus.value = true
    galat.value = ''
    await kanal.putus(id).then(
      (dicabut) => {
        belumTercabut.value = !dicabut
        konfirmasi.value = undefined
        // Pesan hasil sambungan sudah basi, termasuk bila halaman dimuat ulang.
        return router.replace({ path: '/kanal', query: { tab: 'sambungan' } })
      },
      (e: unknown) => (galat.value = pesanGalat(e)),
    )
    memutus.value = false
  }

  return {
    adaHariIni,
    kanal,
    hasil,
    waktu,
    konfirmasi,
    memutus,
    galat,
    belumTercabut,
    tanya,
    putus,
  }
}
