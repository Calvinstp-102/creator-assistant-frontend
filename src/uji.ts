// Untuk data uji saja: uuid yang mudah dibaca, urutannya mengikuti angka.
export const u = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`
