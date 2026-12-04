import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

// Data awal aset perusahaan (muncul otomatis jika localStorage masih kosong)
const dataAwalAset = [
  {
    id: 'AST-001',
    nama: 'MacBook Pro M2 14"',
    kategori: 'Laptop',
    nomorSeri: 'SN-MBP-202601',
    lokasi: 'Ruang IT - Lantai 2',
    kondisi: 'Baik',
    status: 'Tersedia',
    tanggalBeli: '2026-01-15',
    keterangan: 'Laptop operasional tim Frontend Developer'
  },
  {
    id: 'AST-002',
    nama: 'Dell Latitude 5430',
    kategori: 'Laptop',
    nomorSeri: 'SN-DLL-202602',
    lokasi: 'Ruang Operasional',
    kondisi: 'Baik',
    status: 'Dipinjam',
    tanggalBeli: '2026-02-10',
    keterangan: 'Dipakai untuk kegiatan operasional lapangan'
  },
  {
    id: 'AST-003',
    nama: 'Proyektor Epson EB-X500',
    kategori: 'Elektronik',
    nomorSeri: 'SN-EPS-202603',
    lokasi: 'Ruang Meeting Utama',
    kondisi: 'Baik',
    status: 'Tersedia',
    tanggalBeli: '2026-02-20',
    keterangan: 'Proyektor presentasi ruang rapat lantai 1'
  },
  {
    id: 'AST-004',
    nama: 'Monitor LG UltraWide 29"',
    kategori: 'Monitor',
    nomorSeri: 'SN-LGU-202604',
    lokasi: 'Ruang IT - Lantai 2',
    kondisi: 'Baik',
    status: 'Tersedia',
    tanggalBeli: '2026-03-05',
    keterangan: 'Monitor eksternal workstation desain & coding'
  },
  {
    id: 'AST-005',
    nama: 'Printer HP LaserJet Pro M404',
    kategori: 'Elektronik',
    nomorSeri: 'SN-HPL-202605',
    lokasi: 'Ruang Administrasi',
    kondisi: 'Rusak Ringan',
    status: 'Perbaikan',
    tanggalBeli: '2025-11-12',
    keterangan: 'Sedang pengecekan roller penarik kertas'
  },
  {
    id: 'AST-006',
    nama: 'Kamera Sony Alpha A6400',
    kategori: 'Multimedia',
    nomorSeri: 'SN-SNY-202606',
    lokasi: 'Ruang Marketing',
    kondisi: 'Baik',
    status: 'Tersedia',
    tanggalBeli: '2026-04-02',
    keterangan: 'Kamera dokumentasi acara dan konten perusahaan'
  }
]

export const useAsetStore = defineStore('aset', () => {
  // 1. State utama daftar aset
  const daftarAset = ref([])
  const sudahDimuat = ref(false)

  // Simpan perubahan ke localStorage
  function simpanKeStorage() {
    localStorage.setItem('simaset_aset', JSON.stringify(daftarAset.value))
  }

  // 2. Muat data aset dari localStorage (atau isi dengan data awal jika belum ada)
  function muatAset() {
    const tersimpan = localStorage.getItem('simaset_aset')
    if (tersimpan) {
      daftarAset.value = JSON.parse(tersimpan)
    } else {
      daftarAset.value = dataAwalAset
      simpanKeStorage()
    }
    sudahDimuat.value = true
  }

  // Jalankan muatAset otomatis saat store pertama kali dipanggil
  if (!sudahDimuat.value) {
    muatAset()
  }

  // 3. Getters (Computed): Ringkasan statistik aset per status untuk Dashboard
  const totalAset = computed(() => daftarAset.value.length)
  const jumlahTersedia = computed(
    () => daftarAset.value.filter((a) => a.status === 'Tersedia').length
  )
  const jumlahDipinjam = computed(
    () => daftarAset.value.filter((a) => a.status === 'Dipinjam').length
  )
  const jumlahPerbaikan = computed(
    () => daftarAset.value.filter((a) => a.status === 'Perbaikan').length
  )

  // Daftar kategori unik otomatis untuk dropdown filter & form
  const daftarKategoriUnik = computed(() => {
    const semua = daftarAset.value.map((a) => a.kategori.trim()).filter(Boolean)
    return [...new Set(semua)]
  })

  // 4. Helper: Cari 1 aset berdasarkan ID (untuk DetailAsetView & mode Edit)
  function ambilAsetById(id) {
    return daftarAset.value.find((a) => a.id.toLowerCase() === String(id).toLowerCase()) || null
  }

  // Generator kode aset berikutnya (AST-007, dst.)
  function buatIdOtomatis() {
    const maxAngka = daftarAset.value.reduce((max, item) => {
      const angka = parseInt(item.id.replace('AST-', ''), 10)
      return !isNaN(angka) && angka > max ? angka : max
    }, 0)
    return `AST-${String(maxAngka + 1).padStart(3, '0')}`
  }

  // 5. Actions CRUD Aset
  function tambahAset(dataBaru) {
    daftarAset.value.unshift({
      ...dataBaru,
      id: dataBaru.id.trim().toUpperCase()
    })
    simpanKeStorage()
  }

  function ubahAset(idLama, dataUpdate) {
    const index = daftarAset.value.findIndex((a) => a.id === idLama)
    if (index !== -1) {
      daftarAset.value[index] = {
        ...dataUpdate,
        id: dataUpdate.id.trim().toUpperCase()
      }
      simpanKeStorage()
    }
  }

  function hapusAset(id) {
    daftarAset.value = daftarAset.value.filter((a) => a.id !== id)
    simpanKeStorage()
  }

  return {
    daftarAset,
    totalAset,
    jumlahTersedia,
    jumlahDipinjam,
    jumlahPerbaikan,
    daftarKategoriUnik,
    muatAset,
    ambilAsetById,
    buatIdOtomatis,
    tambahAset,
    ubahAset,
    hapusAset
  }
})