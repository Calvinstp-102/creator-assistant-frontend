<script setup lang="ts">
// Isinya harus cocok dengan kode backend. Perubahan berarti: naikkan versi di backend
// (config/persetujuan.php), lalu versi dan tanggal berlaku di ../ketentuan.ts.
import HalamanKebijakan from '../components/HalamanKebijakan.vue'
import { KONTAK } from '../kontak'
</script>

<template>
  <HalamanKebijakan judul="Kebijakan privasi">
    <p>
      Creator Assistant adalah asisten untuk kreator. Aplikasi ini memakai YouTube API Services.
      Google memproses data menurut
      <a href="http://www.google.com/policies/privacy" target="_blank" rel="noopener"
        >Kebijakan Privasi Google</a
      >.
    </p>

    <h2>Data yang kami ambil dari YouTube</h2>
    <p>
      Setelah Anda menyambungkan kanal, kami meminta izin yang hanya membaca. Kami tidak bisa
      mengunggah, mengubah, atau menghapus apa pun di YouTube.
    </p>
    <ul>
      <li>Identitas dan judul kanal.</li>
      <li>Daftar video: judul, tanggal terbit, durasi, dan alamat gambar mini.</li>
      <li>
        Angka kanal dan video, misalnya jumlah tayangan, menit ditonton, serta subscriber yang
        bertambah dan berkurang.
      </li>
    </ul>
    <p>
      Data ini dipakai untuk menampilkan angka kanal, menyusun laporan dan pengingat, menyusun
      jadwal, dan menjawab pertanyaan Anda. Token izin dari Google disimpan terenkripsi.
    </p>
    <p>
      Kami menyimpan alamat gambar mini video, bukan gambarnya. Gambar dimuat peramban Anda langsung
      dari server Google, sehingga Google menerima alamat IP dan jenis peramban Anda.
    </p>

    <h2>Data yang Anda berikan dan yang tercatat</h2>
    <ul>
      <li>Nama, email, sandi, dan zona waktu akun.</li>
      <li>
        Isi yang Anda buat: jadwal, daftar persiapan, bank ide, draf beserta topik, nama tamu, dan
        catatan, pertanyaan di chat, serta pengaturan.
      </li>
      <li>Transkrip yang Anda tempel dipakai untuk membuat draf dan tidak disimpan.</li>
      <li>Sesi masuk menyimpan alamat IP dan jenis peramban (user agent).</li>
      <li>Catatan pemakaian dan biaya AI.</li>
    </ul>

    <h2>Pihak lain yang menerima data</h2>
    <p>
      <strong>Anthropic (penyedia AI).</strong> Saat fitur AI bekerja, termasuk saat narasi laporan
      mingguan disusun, kami mengirim bahan yang diperlukan:
    </p>
    <ul>
      <li>pertanyaan Anda dan sampai 10 pesan sebelumnya;</li>
      <li>angka kanal, judul video, tanggal, dan durasi;</li>
      <li>judul dan status jadwal, bank ide beserta catatannya, dan judul episode;</li>
      <li>topik, nama tamu, catatan, dan transkrip untuk draf.</li>
    </ul>
    <p>Nama dan email akun Anda tidak disertakan.</p>
    <p>
      <strong>Penyedia email.</strong> Email yang kami kirim ke alamat Anda bisa memuat angka, judul
      video, narasi laporan, serta judul jadwal dan ide. Isi email yang sudah terkirim tinggal di
      kotak surat Anda.
    </p>
    <p>Data Anda tidak dijual dan tidak dipakai untuk iklan.</p>

    <h2>Lama penyimpanan</h2>
    <ul>
      <li>Statistik kanal dan video: paling lama 36 bulan.</li>
      <li>
        Judul kanal, judul, keterangan, dan alamat gambar mini video, narasi laporan, dan chat: 30
        hari.
      </li>
      <li>ID kanal dan video serta token izin Google: sampai kanal diputus atau akun dihapus.</li>
      <li>
        Riwayat perekaman data: 30 hari. Catatan perekaman berhasil yang terakhir untuk tiap kanal
        bisa disimpan lebih lama.
      </li>
      <li>
        Data sesi (alamat IP dan user agent): sesi kedaluwarsa sesudah 120 menit tanpa aktivitas,
        lalu datanya dibuang secara berkala.
      </li>
      <li>Log server: 30 hari. Log perawatan berkala: 14 hari.</li>
      <li>Kanal yang terputus karena izin tidak berlaku: dihapus sesudah 7 hari.</li>
      <li>Undangan yang belum dipakai: berlaku 7 hari, lalu dihapus.</li>
      <li>
        Akun, jadwal, ide, draf, notifikasi, dan pengaturan: disimpan tanpa batas waktu sampai Anda
        menghapusnya.
      </li>
    </ul>
    <p>Penghapusan berkala dijalankan saat server aktif, jadi bisa mundur bila server mati.</p>
    <p>
      Saat struktur basis data diubah, salinan cadangan yang berisi data dibuat di komputer server.
      Salinan itu dihapus paling lambat 7 hari sesudahnya.
    </p>

    <h2>Cookie dan penyimpanan di peramban</h2>
    <ul>
      <li>Cookie sesi, untuk tetap masuk; kedaluwarsa sesudah 120 menit tanpa aktivitas.</li>
      <li>Cookie XSRF-TOKEN, untuk mengamankan pengiriman formulir.</li>
      <li>Pilihan tema, disimpan di penyimpanan lokal peramban.</li>
    </ul>
    <p>Tidak ada pelacak atau cookie iklan.</p>

    <h2>Menghapus data dan mencabut izin</h2>
    <ul>
      <li>
        Putuskan kanal di menu Kanal, Sambungan:izin dicabut di Google dan data kanal dihapus.
      </li>
      <li>
        Hapus akun di halaman Pengaturan (atau halaman persetujuan): semua data akun dihapus.
        Salinan cadangan, bila ada, hilang paling lambat 7 hari. Catatan biaya AI tersisa tanpa
        identitas.
      </li>
      <li>
        Anda juga bisa mencabut izin kapan saja di
        <a
          href="https://security.google.com/settings/security/permissions"
          target="_blank"
          rel="noopener"
          >pengaturan izin akun Google</a
        >.
      </li>
    </ul>
    <p>
      Bila ada versi kebijakan baru yang belum Anda setujui, putus kanal belum bisa dipakai. Gunakan
      hapus akun, atau cabut izin di halaman Google. Pencabutan izin di Google baru terdeteksi
      sesudah Anda menyetujui.
    </p>
    <p>Memutus kanal atau menghapus akun tidak menghapus apa pun di YouTube.</p>

    <h2>Perubahan dan kontak</h2>
    <p>Bila cara pemakaian data berubah secara berarti, Anda diminta setuju lagi.</p>
    <p>
      Penanggung jawab: {{ KONTAK.nama }},
      <a :href="`mailto:${KONTAK.email}`">{{ KONTAK.email }}</a>.
    </p>
  </HalamanKebijakan>
</template>
