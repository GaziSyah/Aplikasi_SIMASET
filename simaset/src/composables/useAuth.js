import { computed } from 'vue'

export function useAuth() {
  const userAktif = computed(() => {
    const raw = sessionStorage.getItem('simaset_user')
    return raw ? JSON.parse(raw) : null
  })

  const roleAktif = computed(() =>
    String(userAktif.value?.role || 'staff').toLowerCase()
  )

  // Superadmin & Admin 1 (admin_aset) boleh tambah/edit master aset
  const bisaKelolaAset = computed(() =>
    ['superadmin', 'admin_aset', 'admin'].includes(roleAktif.value)
  )

  // Superadmin & Admin 2 (admin_pinjam) boleh catat peminjaman & pengembalian
  const bisaKelolaPeminjaman = computed(() =>
    ['superadmin', 'admin_pinjam', 'admin'].includes(roleAktif.value)
  )

  // Superadmin & Admin 3 (admin_karyawan) boleh kelola data karyawan
  const bisaKelolaKaryawan = computed(() =>
    ['superadmin', 'admin_karyawan'].includes(roleAktif.value)
  )

  return {
    userAktif,
    roleAktif,
    bisaKelolaAset,
    bisaKelolaPeminjaman,
    bisaKelolaKaryawan
  }
}

export function labelRoleTampil(role) {
  const r = String(role || '').toLowerCase()
  if (r === 'superadmin') return 'Superadmin'
  if (r === 'admin_aset') return 'Admin 1 (Aset)'
  if (r === 'admin_pinjam') return 'Admin 2 (Peminjaman)'
  if (r === 'admin_karyawan') return 'Admin 3 (Karyawan)'
  if (r === 'admin') return 'Admin'
  return 'Staff'
}