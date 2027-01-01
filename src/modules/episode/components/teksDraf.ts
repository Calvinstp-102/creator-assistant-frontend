import { ref } from 'vue'

/** Angka di `daftar` yang muncul di teks, bukan sebagai bagian dari angka lain. */
export function angkaDiTeks(teks: string, daftar: string[]): string[] {
  // Titik ribuan dibuang juga, karena server bisa menyebut 3.000 sebagai 3000.
  const rupa = [teks, teks.replace(/(?<=\d)\.(?=\d{3}(?!\d))/g, '')].map((t) => t.toLowerCase())
  return daftar.filter((angka) => {
    const aman = angka.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const awal = /^\p{L}/u.test(angka) ? '\\p{L}' : '\\p{N}|\\p{N}[.,]'
    const pola = new RegExp(`(?<!${awal})${aman}(?!\\p{N}|[.,]\\p{N})`, 'u')
    return rupa.some((t) => pola.test(t))
  })
}

/** Teks dipotong di angka yang perlu dicek, untuk disorot. `cek` true = potongan disorot. */
export function potongAngka(teks: string, daftar: string[]): { teks: string; cek: boolean }[] {
  const pola = angkaDiTeks(teks, daftar)
    .sort((a, b) => b.length - a.length)
    // Titik ribuan di teks boleh ada walau server menyebutnya tanpa titik.
    .map((a) => [...a].map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(?:\\.(?=\\d))?'))
  if (!pola.length) return [{ teks, cek: false }]
  return teks
    .split(new RegExp(`(?<![\\p{N}]|\\p{N}[.,])(${pola.join('|')})(?!\\p{N}|[.,]\\p{N})`, 'iu'))
    .map((t, i) => ({ teks: t, cek: i % 2 === 1 }))
    .filter((p) => p.teks)
}

/** Status tombol Salin; teks disalin apa adanya sebagai teks biasa. */
export function pakaiSalin() {
  const pesan = ref('')
  async function salin(teks: string, nama: string): Promise<void> {
    pesan.value = await Promise.resolve()
      .then(() => navigator.clipboard.writeText(teks))
      .then(
        () => `${nama} disalin.`,
        () => `${nama} tidak bisa disalin. Pilih teksnya lalu salin sendiri.`,
      )
  }
  return { pesan, salin }
}
