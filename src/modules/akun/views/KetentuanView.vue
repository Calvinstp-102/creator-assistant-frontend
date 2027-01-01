<script setup lang="ts">
import HalamanKebijakan from '../components/HalamanKebijakan.vue'
import { KONTAK } from '../kontak'
</script>

<template>
  <HalamanKebijakan judul="Ketentuan pemakaian">
    <p>Dengan memakai Creator Assistant, Anda menyetujui ketentuan ini.</p>

    <h2>YouTube</h2>
    <p>
      Aplikasi ini memakai YouTube API Services. Dengan memakainya, Anda juga terikat oleh
      <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener"
        >Ketentuan Layanan YouTube</a
      >.
    </p>
    <p>Creator Assistant tidak berafiliasi dengan, dan tidak didukung oleh, YouTube atau Google.</p>

    <h2>Saran AI</h2>
    <p>
      Saran, narasi, dan draf dibuat oleh AI dan bisa salah. Periksa sebelum dipakai. Keputusan
      tentang konten dan kanal tetap ada pada Anda.
    </p>

    <h2>Yang dilarang</h2>
    <ul>
      <li>Menyambungkan kanal yang bukan milik Anda atau tanpa izin pemiliknya.</li>
      <li>Membobol, mengganggu, atau membebani layanan, atau mengambil data pengguna lain.</li>
      <li>Memakai aplikasi untuk melanggar hukum atau ketentuan YouTube.</li>
    </ul>

    <h2>Penghentian akun</h2>
    <p>Anda bisa menghapus akun kapan saja. Akun yang melanggar ketentuan ini bisa dihentikan.</p>

    <h2>Privasi</h2>
    <p>
      Cara kami memakai data dijelaskan di <RouterLink to="/privasi">Kebijakan privasi</RouterLink>.
    </p>

    <h2>Kontak</h2>
    <p>
      Penanggung jawab: {{ KONTAK.nama }},
      <a :href="`mailto:${KONTAK.email}`">{{ KONTAK.email }}</a>.
    </p>
  </HalamanKebijakan>
</template>
