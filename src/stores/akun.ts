import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, GalatApi, padaBelumMasuk, pesanGalat, type Pengguna } from '../api/klien'
import { useDrafStore } from './draf'

export const useAkunStore = defineStore('akun', () => {
  // undefined: belum diperiksa. null: belum masuk.
  const pengguna = ref<Pengguna | null>()
  const galat = ref('')
  /** Pemberitahuan yang tampil di halaman masuk, misalnya sesudah akun dihapus. */
  const catatan = ref('')

  padaBelumMasuk(() => (pengguna.value = null))

  async function pastikan(): Promise<boolean> {
    if (pengguna.value === undefined) {
      galat.value = ''
      await api.saya().then(
        ({ data }) => (pengguna.value = data),
        (e: unknown) => {
          // Selain 401, status masuk belum diketahui sehingga diperiksa lagi nanti.
          if (!(e instanceof GalatApi && e.status === 401)) galat.value = pesanGalat(e)
        },
      )
    }
    return !!pengguna.value
  }

  function setel(data: Pengguna): void {
    pengguna.value = data
    galat.value = ''
    catatan.value = ''
  }

  const masuk = async (email: string, sandi: string) =>
    setel((await api.masuk({ email, sandi })).data)

  const terimaUndangan = async (token: string, nama: string, sandi: string) =>
    setel((await api.terimaUndangan({ token, nama, sandi })).data)

  async function keluar(): Promise<void> {
    const draf = useDrafStore()
    await api.keluar().catch((e: unknown) => {
      // Sesi sudah habis saat menekan Keluar: niatnya tetap keluar.
      if (e instanceof GalatApi && e.status === 401) draf.kosongkan()
      throw e
    })
    draf.kosongkan()
    pengguna.value = null
  }

  /** false bila akses di Google perlu dicabut sendiri. */
  async function hapus(sandi: string): Promise<boolean> {
    const { data } = await api.hapusAkun(sandi)
    catatan.value = data.dicabut_di_google
      ? 'Akun dan semua datanya sudah dihapus.'
      : 'Akun dan datanya sudah dihapus, tetapi akses di Google belum tercabut. Cabut sendiri di myaccount.google.com/permissions.'
    useDrafStore().kosongkan()
    pengguna.value = null
    return data.dicabut_di_google
  }

  return { pengguna, galat, catatan, pastikan, masuk, terimaUndangan, keluar, hapus }
})
