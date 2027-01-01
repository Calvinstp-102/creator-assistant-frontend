// Menu dari server, disaring ke halaman yang memang ada di aplikasi ini dan modulnya menyala.
import type { RouteLocationNormalizedLoaded, Router } from 'vue-router'
import { IKON, type NamaIkon } from './components/IkonGaris.vue'
import type { MenuSaya } from './modulApi'
import { useModulStore } from './stores/modul'

export interface ButirMenu {
  id: string
  nama: string
  ikon?: NamaIkon
  ke: string
}
/** Tanpa `ke`: kepala kelompok, isinya di `anak`. */
export interface KelompokMenu extends Omit<ButirMenu, 'ke'> {
  ke?: string
  anak: ButirMenu[]
}

/** Ikon yang belum dikenal aplikasi tidak digambar. */
export const ikonDikenal = (nama: string | null): NamaIkon | undefined =>
  IKON.find((i) => i === nama)

export const modulBerhalaman = (router: Router, kode: string) =>
  router.getRoutes().some((r) => r.meta.modul === kode)

export const adaHalaman = (router: Router, alamat: string) =>
  !router.resolve(alamat).matched.some((r) => r.meta.takAda)

/** Halaman ini mengalihkan akun yang sudah masuk; jadi tujuan menu bisa membuat putaran. */
const BUKAN_TUJUAN = ['/masuk', '/persetujuan']

function bisaDibuka(router: Router, alamat: string, modul: string | null): boolean {
  if (!adaHalaman(router, alamat) || (modul !== null && !modulBerhalaman(router, modul)))
    return false
  if (router.resolve(alamat).matched.some((r) => BUKAN_TUJUAN.includes(r.path))) return false
  // Alamatnya bisa milik modul lain daripada yang tertulis di menunya.
  const pemilik = router.resolve(alamat).meta.modul
  return pemilik === undefined || useModulStore().nyala(pemilik)
}

export function menuTampil(router: Router): KelompokMenu[] {
  const butir = (m: Omit<MenuSaya, 'anak'>): ButirMenu[] =>
    m.alamat !== null && bisaDibuka(router, m.alamat, m.modul)
      ? [{ id: m.id, nama: m.nama, ikon: ikonDikenal(m.ikon), ke: m.alamat }]
      : []
  return (useModulStore().isi?.menu ?? []).flatMap((m): KelompokMenu[] => {
    if (m.alamat !== null) return butir(m).map((b) => ({ ...b, anak: [] }))
    const anak = m.anak.flatMap(butir)
    return anak.length ? [{ id: m.id, nama: m.nama, ikon: ikonDikenal(m.ikon), anak }] : []
  })
}

/** Tujuan pengganti saat halaman yang diminta milik modul yang mati. */
export function menuPertama(router: Router): string {
  const pertama = menuTampil(router)[0]
  return pertama?.ke ?? pertama?.anak[0]?.ke ?? '/pengaturan'
}

/**
 * Butir menu untuk halaman yang sedang dibuka: alamat yang sama (query menu harus cocok semua),
 * kalau tidak ada, menu yang menaungi alamatnya (/episode untuk /episode/<id>).
 */
export function butirKini(
  router: Router,
  menu: KelompokMenu[],
  rute: RouteLocationNormalizedLoaded,
): string | undefined {
  const semua = menu
    .flatMap((m) => (m.ke === undefined ? m.anak : [{ ...m, ke: m.ke }]))
    .map((b) => ({ id: b.id, tujuan: router.resolve(b.ke) }))
  const sama = semua
    .filter(
      ({ tujuan }) =>
        tujuan.path === rute.path &&
        Object.entries(tujuan.query).every(([kunci, nilai]) => rute.query[kunci] === nilai),
    )
    .sort((a, b) => Object.keys(b.tujuan.query).length - Object.keys(a.tujuan.query).length)
  const naungan = semua
    .filter(({ tujuan }) => tujuan.path !== '/' && rute.path.startsWith(`${tujuan.path}/`))
    .sort((a, b) => b.tujuan.path.length - a.tujuan.path.length)
  return (sama[0] ?? naungan[0])?.id
}
