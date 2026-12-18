import { ref, computed } from 'vue'
import { labelRoleTampil } from './useAuth'

// 1. State bersama (Single Source of Truth) agar seluruh halaman membaca data yang sama
const daftarKaryawan = ref([])
const sudahDimuat = ref(false)
const ROLE_ADMIN_WAJIB_ADA = ['superadmin', 'admin_aset', 'admin_pinjam', 'admin_karyawan']
const KEY_COUNTER_KARYAWAN = 'simaset_last_karyawan_id'

function ambilAngkaKodeKaryawan(kode) {
  const angka = parseInt(String(kode || '').replace(/^KRY-/i, ''), 10)
  return !isNaN(angka) && angka > 0 ? angka : 0
}

const dataAwalKaryawan = [
  {
    kode: 'KRY-01',
    nama: 'Agus Supriadidi',
    alamat: 'Jl. Raden Patah No. 11, Batam Center',
    divisi: 'Divisi IT',
    role: 'superadmin',
    email: 'superadmin@simaset.id',
    password: '123456'
  },
  {
    kode: 'KRY-02',
    nama: 'Bambang Yudi Sadeo',
    alamat: 'Bengkong Langit, blok B no 223',
    divisi: 'Divisi Inventaris',
    role: 'admin_aset',
    email: 'admin.aset@simaset.id',
    password: '123456'
  },
  {
    kode: 'KRY-03',
    nama: 'Siti Rahmawati',
    alamat: 'Perum. Dutamas Blok E No. 8, Batam Kota',
    divisi: 'Divisi Operasional',
    role: 'admin_pinjam',
    email: 'admin.pinjam@simaset.id',
    password: '123456'
  },
  {
    kode: 'KRY-04',
    nama: 'Mariana Budy',
    alamat: 'Taman Raya thp 3, Batam Kota',
    divisi: 'Divisi Keuangan',
    role: 'staff',
    email: 'budy@simaset.id',
    password: '123456'
  },
  {
    kode: 'KRY-05',
    nama: 'Alex Santoso',
    alamat: 'Bengkong Harapan II Blok P no. 161',
    divisi: 'Divisi Operasional',
    role: 'staff',
    email: 'alex@simaset.id',
    password: '123456'
  },
  {
    kode: 'KRY-06',
    nama: 'Rina Kusuma',
    alamat: 'Komp. Orchid Blok D no. 2',
    divisi: 'Divisi Sales',
    role: 'staff',
    email: 'rina@simaset.id',
    password: '123456'
  },
  {
    kode: 'KRY-07',
    nama: 'Hendra Wijaya',
    alamat: 'Komp. Tiban Indah Permai Blok C No. 14',
    divisi: 'Divisi HRD',
    role: 'admin_karyawan',
    email: 'admin.karyawan@simaset.id',
    password: '123456'
  }
]

function simpanKeStorage() {
  localStorage.setItem('simaset_karyawan', JSON.stringify(daftarKaryawan.value))
}

function hitungNomorTertinggi() {
  const maxKaryawan = daftarKaryawan.value.reduce(
    (max, item) => Math.max(max, ambilAngkaKodeKaryawan(item.kode)),
    0
  )

  let maxRiwayat = 0
  try {
    const riwayatTersimpan = localStorage.getItem('simaset_peminjaman')
    if (riwayatTersimpan) {
      const daftarRiwayat = JSON.parse(riwayatTersimpan)
      if (Array.isArray(daftarRiwayat)) {
        maxRiwayat = daftarRiwayat.reduce(
          (max, item) => Math.max(max, ambilAngkaKodeKaryawan(item.kodePeminjam)),
          0
        )
      }
    }
  } catch {
    maxRiwayat = 0
  }

  const maxCounter = parseInt(localStorage.getItem(KEY_COUNTER_KARYAWAN) || '0', 10)
  return Math.max(maxKaryawan, maxRiwayat, isNaN(maxCounter) ? 0 : maxCounter)
}

function perbaruiCounterKaryawan(angkaBaru = 0) {
  const tertinggi = Math.max(hitungNomorTertinggi(), angkaBaru)
  localStorage.setItem(KEY_COUNTER_KARYAWAN, String(tertinggi))
  return tertinggi
}

export function useKaryawan() {
  // 2. Muat data karyawan dari localStorage + migrasi otomatis akun demo
  function muatKaryawan() {
    const tersimpan = localStorage.getItem('simaset_karyawan')
    if (tersimpan) {
      const parsed = JSON.parse(tersimpan)
      let adaPerubahan = false
      const hasilMap = parsed.map((k) => {
        if (!k.password || k.password.length < 6) {
          adaPerubahan = true
          return { ...k, password: '123456' }
        }
        return k
      })

      const sudahAdaAdminKaryawan = hasilMap.some(
        (k) =>
          String(k.role || '').toLowerCase() === 'admin_karyawan' ||
          String(k.email || '').toLowerCase() === 'admin.karyawan@simaset.id'
      )
      if (!sudahAdaAdminKaryawan) {
        const kodeBaru = hasilMap.some((k) => k.kode === 'KRY-07')
          ? `KRY-${String(hasilMap.length + 1).padStart(2, '0')}`
          : 'KRY-07'
        hasilMap.push({
          kode: kodeBaru,
          nama: 'Hendra Wijaya',
          alamat: 'Komp. Tiban Indah Permai Blok C No. 14',
          divisi: 'Divisi HRD',
          role: 'admin_karyawan',
          email: 'admin.karyawan@simaset.id',
          password: '123456'
        })
        adaPerubahan = true
      }

      daftarKaryawan.value = hasilMap
      if (adaPerubahan) simpanKeStorage()
    } else {
      daftarKaryawan.value = dataAwalKaryawan
      simpanKeStorage()
    }
    perbaruiCounterKaryawan()
    sudahDimuat.value = true
  }

  if (!sudahDimuat.value) {
    muatKaryawan()
  }

  // 3. Helper hitung jumlah pemegang role & cek apakah role admin termasuk wajib ada minimal 1
  const daftarDivisiUnik = computed(() => {
    const semua = daftarKaryawan.value.map((k) => k.divisi.trim()).filter(Boolean)
    return [...new Set(semua)]
  })

  function isRoleAdminWajibAda(role) {
    return ROLE_ADMIN_WAJIB_ADA.includes(String(role || '').toLowerCase())
  }

  function hitungJumlahRole(role) {
    const target = String(role || '').toLowerCase()
    return daftarKaryawan.value.filter(
      (k) => String(k.role || 'staff').toLowerCase() === target
    ).length
  }

  // Generator kode karyawan berikutnya (permanen, tidak pernah mengulang ID yang sudah pernah dipakai)
  function buatKodeOtomatis() {
    const tertinggi = hitungNomorTertinggi()
    return `KRY-${String(tertinggi + 1).padStart(2, '0')}`
  }

  // 4. CRUD Karyawan dengan proteksi minimal 1 admin per role
  function tambahKaryawan(dataBaru) {
    const kodeBersih = String(dataBaru.kode || '').trim().toUpperCase()
    const emailBersih = (dataBaru.email || `${kodeBersih.toLowerCase()}@simaset.id`)
      .trim()
      .toLowerCase()

    daftarKaryawan.value.push({
      ...dataBaru,
      kode: kodeBersih,
      email: emailBersih,
      password:
        dataBaru.password && dataBaru.password.length >= 6 ? dataBaru.password : '123456'
    })
    simpanKeStorage()
    perbaruiCounterKaryawan(ambilAngkaKodeKaryawan(kodeBersih))
  }

  function ubahKaryawan(kodeLama, dataUpdate) {
    const index = daftarKaryawan.value.findIndex((k) => k.kode === kodeLama)
    if (index === -1) return { sukses: false, pesan: 'Data karyawan tidak ditemukan.' }

    const roleLama = String(daftarKaryawan.value[index].role || 'staff').toLowerCase()
    const roleBaru = String(dataUpdate.role || 'staff').toLowerCase()

    if (
      roleLama !== roleBaru &&
      isRoleAdminWajibAda(roleLama) &&
      hitungJumlahRole(roleLama) <= 1
    ) {
      return {
        sukses: false,
        pesan: `Minimal harus ada 1 akun ${labelRoleTampil(roleLama)} aktif. Tambahkan atau tunjuk pengganti dulu sebelum mengubah role akun ini.`
      }
    }

    const kodeBersih = String(dataUpdate.kode || '').trim().toUpperCase()
    const emailBersih = (dataUpdate.email || `${kodeBersih.toLowerCase()}@simaset.id`)
      .trim()
      .toLowerCase()

    daftarKaryawan.value[index] = {
      ...dataUpdate,
      kode: kodeBersih,
      role: roleBaru,
      email: emailBersih
    }
    simpanKeStorage()
    perbaruiCounterKaryawan(ambilAngkaKodeKaryawan(kodeBersih))
    return { sukses: true }
  }

  function hapusKaryawanByKode(kode) {
    const target = daftarKaryawan.value.find((k) => k.kode === kode)
    if (!target) return { sukses: false, pesan: 'Data karyawan tidak ditemukan.' }

    const roleTarget = String(target.role || 'staff').toLowerCase()
    if (isRoleAdminWajibAda(roleTarget) && hitungJumlahRole(roleTarget) <= 1) {
      return {
        sukses: false,
        pesan: `Tidak dapat menghapus ${target.nama} karena merupakan satu-satunya akun ${labelRoleTampil(roleTarget)} yang aktif.`
      }
    }

    perbaruiCounterKaryawan(ambilAngkaKodeKaryawan(target.kode))
    daftarKaryawan.value = daftarKaryawan.value.filter((k) => k.kode !== kode)
    simpanKeStorage()
    return { sukses: true }
  }

  // 5. Validasi login karyawan
  function cekLoginKaryawan(identitasInput, passwordInput) {
    const input = identitasInput.trim()
    const cocok = daftarKaryawan.value.find((k) => {
      const emailKaryawan = (k.email || `${k.kode.toLowerCase()}@simaset.id`).trim()
      return (
        (emailKaryawan === input || k.kode === input) &&
        (k.password || '123456') === passwordInput
      )
    })

    if (!cocok) return null

    const roleNormal = cocok.role.toLowerCase()
    return {
      kode: cocok.kode,
      email: cocok.email || `${cocok.kode.toLowerCase()}@simaset.id`,
      nama: cocok.nama,
      role: roleNormal,
      jabatan: `${labelRoleTampil(roleNormal)} - ${cocok.divisi}`
    }
  }

  return {
    daftarKaryawan,
    daftarDivisiUnik,
    muatKaryawan,
    isRoleAdminWajibAda,
    hitungJumlahRole,
    buatKodeOtomatis,
    tambahKaryawan,
    ubahKaryawan,
    hapusKaryawanByKode,
    cekLoginKaryawan
  }
}