// Dijalankan sebelum halaman digambar agar tema pilihan tidak berkedip. Pasangan src/global/tema.ts.
try {
  const pilihan = localStorage.getItem('tema')
  if (pilihan === 'terang' || pilihan === 'gelap') document.documentElement.dataset.tema = pilihan
} catch {
  // Penyimpanan diblokir: ikut sistem.
}
