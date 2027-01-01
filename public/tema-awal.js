// Dijalankan sebelum halaman digambar agar desain dan mode pilihan tidak berkedip.
// Pasangan src/global/tema.ts.
let desain = 'sederhana'
try {
  const pilihan = localStorage.getItem('tema')
  if (pilihan === 'terang' || pilihan === 'gelap') document.documentElement.dataset.tema = pilihan
  const simpanan = localStorage.getItem('desain')
  if (['pita', 'koran-data', 'warung-pop', 'klasik'].includes(simpanan)) desain = simpanan
} catch {
  // Penyimpanan diblokir: desain default, mode ikut sistem.
}
document.documentElement.dataset.desain = desain
