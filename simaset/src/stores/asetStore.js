import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

const KEY_COUNTER_ASET = 'simaset_last_aset_id'

function ambilAngkaKodeAset(kode) {
  const angka = parseInt(String(kode || '').replace(/^AST-/i, ''), 10)
  return !isNaN(angka) && angka > 0 ? angka : 0
}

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

  function hitungNomorTertinggi() {
    const maxAset = daftarAset.value.reduce(
      (max, item) => Math.max(max, ambilAngkaKodeAset(item.id)),
      0
    )

    let maxRiwayat = 0
    try {
      const riwayatTersimpan = localStorage.getItem('simaset_peminjaman')
      if (riwayatTersimpan) {
        const daftarRiwayat = JSON.parse(riwayatTersimpan)
        if (Array.isArray(daftarRiwayat)) {
          maxRiwayat = daftarRiwayat.reduce(
            (max, item) => Math.max(max, ambilAngkaKodeAset(item.kodeAset)),
            0
          )
        }
      }
    } catch {
      maxRiwayat = 0
    }

    const maxCounter = parseInt(localStorage.getItem(KEY_COUNTER_ASET) || '0', 10)
    return Math.max(maxAset, maxRiwayat, isNaN(maxCounter) ? 0 : maxCounter)
  }

  function perbaruiCounterAset(angkaBaru = 0) {
    const tertinggi = Math.max(hitungNomorTertinggi(), angkaBaru)
    localStorage.setItem(KEY_COUNTER_ASET, String(tertinggi))
    return tertinggi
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
    perbaruiCounterAset()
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

  // 4. Getters Notifikasi Kondisi Barang Rusak & Maintenance
  const asetMaintenance = computed(() =>
    daftarAset.value.filter(
      (a) => a.status === 'Perbaikan' || a.kondisi === 'Rusak Berat'
    )
  )

  const asetRusakRingan = computed(() =>
    daftarAset.value.filter(
      (a) => a.status !== 'Perbaikan' && a.kondisi === 'Rusak Ringan'
    )
  )

  const asetBermasalah = computed(() => {
    const daftarKritis = asetMaintenance.value.map((a) => ({
      ...a,
      levelNotif: 'danger',
      labelNotif: a.kondisi === 'Rusak Berat' ? 'Rusak Berat / Maintenance' : 'Maintenance'
    }))

    const daftarPeringatan = asetRusakRingan.value.map((a) => ({
      ...a,
      levelNotif: 'warning',
      labelNotif: 'Rusak Ringan'
    }))

    return [...daftarKritis, ...daftarPeringatan]
  })

  const totalNotifKondisi = computed(() => asetBermasalah.value.length)

  // Daftar kategori unik otomatis untuk dropdown filter & form
  const daftarKategoriUnik = computed(() => {
    const semua = daftarAset.value.map((a) => a.kategori.trim()).filter(Boolean)
    return [...new Set(semua)]
  })

  // 5. Helper: Cari 1 aset berdasarkan ID (untuk DetailAsetView & mode Edit)
  function ambilAsetById(id) {
    return daftarAset.value.find((a) => a.id.toLowerCase() === String(id).toLowerCase()) || null
  }

  // Generator kode aset berikutnya (permanen, tidak pernah mengulang ID yang sudah pernah dipakai)
  function buatIdOtomatis() {
    const tertinggi = hitungNomorTertinggi()
    return `AST-${String(tertinggi + 1).padStart(3, '0')}`
  }

  // 6. Actions CRUD Aset
  function tambahAset(dataBaru) {
    const idBersih = dataBaru.id.trim().toUpperCase()
    daftarAset.value.unshift({
      ...dataBaru,
      id: idBersih
    })
    simpanKeStorage()
    perbaruiCounterAset(ambilAngkaKodeAset(idBersih))
  }

  function ubahAset(idLama, dataUpdate) {
    const index = daftarAset.value.findIndex((a) => a.id === idLama)
    if (index !== -1) {
      const idBersih = dataUpdate.id.trim().toUpperCase()
      daftarAset.value[index] = {
        ...dataUpdate,
        id: idBersih
      }
      simpanKeStorage()
      perbaruiCounterAset(ambilAngkaKodeAset(idBersih))
    }
  }

  function hapusAset(id) {
    perbaruiCounterAset(ambilAngkaKodeAset(id))
    daftarAset.value = daftarAset.value.filter((a) => a.id !== id)
    simpanKeStorage()
  }

  return {
    daftarAset,
    totalAset,
    jumlahTersedia,
    jumlahDipinjam,
    jumlahPerbaikan,
    asetMaintenance,
    asetRusakRingan,
    asetBermasalah,
    totalNotifKondisi,
    daftarKategoriUnik,
    muatAset,
    ambilAsetById,
    buatIdOtomatis,
    tambahAset,
    ubahAset,
    hapusAset
  }
})