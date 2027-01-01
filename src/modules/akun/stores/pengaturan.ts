import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, type Pengaturan } from '../api'
import { awal, pemuat, type Bagian } from '../../../global/pemuat'

export const usePengaturanStore = defineStore('pengaturan', () => {
  const data = ref<Bagian<Pengaturan>>(awal())
  const isi = pemuat<Pengaturan>(data)

  const muat = () => isi.muat(api.pengaturan)

  function buka(): Promise<void> {
    isi.kosongkan()
    return muat()
  }

  const simpan = async (baru: Pengaturan): Promise<void> => {
    await api.simpanPengaturan(baru)
  }

  return { data, buka, muat, simpan, kosongkan: isi.kosongkan }
})
