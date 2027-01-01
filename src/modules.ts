// Satu tempat mengaktifkan atau menonaktifkan modul. Harus diubah bersama backend/config/modul.php,
// lalu frontend dibangun ulang. Akun dan kanal wajib, jadi tidak punya sakelar.
// Episode butuh rencana: rencana mati = episode mati.
export const MODUL = {
  dashboard: true,
  laporan: true,
  tanya: true,
  rencana: true,
  episode: true,
}
