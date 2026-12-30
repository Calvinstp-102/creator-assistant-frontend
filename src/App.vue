<script setup lang="ts">
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAkunStore } from './stores/akun'

const akun = useAkunStore()
const rute = useRoute()
const router = useRouter()

// Keluar, hapus akun, atau sesi habis: tinggalkan halaman yang perlu masuk.
watch(
  () => akun.pengguna,
  (pengguna) => {
    if (pengguna === null && rute.meta.perluMasuk) void router.push('/masuk')
  },
)
</script>

<template>
  <nav v-if="akun.pengguna">
    <RouterLink to="/dashboard">Dashboard</RouterLink>
    |
    <RouterLink to="/kanal">Kanal</RouterLink>
    |
    <RouterLink to="/akun">Akun</RouterLink>
  </nav>
  <RouterView />
</template>
