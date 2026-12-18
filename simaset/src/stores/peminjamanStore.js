import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useAsetStore } from './asetStore'

// Batas maksimal aset yang boleh sedang dipinjam bersamaan oleh 1 karyawan (Single Source of Truth)
export const BATAS_MAKSIMAL_PINJAM = 2

// Helper format tanggal lokal YYYY-MM-DD (mengikuti jam lokal WIB, bukan UTC)
export function ambilTanggalHariIniLokal() {
  const sekarang = new Date()
  const tahun = sekarang.getFullYear()
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0')
  const tanggal = String(sekarang.getDate()).padStart(2, '0')
  return `${tahun}-${bulan}-${tanggal}`
}

function normalisasiTeks(nilai) {
  return String(nilai || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

// Data awal transaksi peminjaman (konsisten dengan status awal asetStore: AST-002 sedang Dipinjam)
const dataAwalPeminjaman = [
  {
    id: 'PJM-003',
    kodeAset: 'AST-002',
    namaAset: 'Dell Latitude 5430',
    kodePeminjam: 'KRY-05',
    namaPeminjam: 'Alex Santoso',
    divisi: 'Divisi Operasional',
    tglPinjam: '2026-11-13',
    estimasiKembali: '2026-12-10',
    tglKembali: null,
    keperluan: 'Operasional survei lapangan dan presentasi klien',
    catatanKembali: '',
    kondisiKembali: '',
    status: 'Dipinjamkan'
  },
  {
    id: 'PJM-002',
    kodeAset: 'AST-001',
    namaAset: 'MacBook Pro M2 14"',
    kodePeminjam: 'KRY-04',
    namaPeminjam: 'Mariana Budy',
    divisi: 'Divisi Keuangan',
    tglPinjam: '2026-11-04',
    estimasiKembali: '2026-11-11',
    tglKembali: '2026-11-11',
    keperluan: 'Rekap laporan keuangan bulanan',
    catatanKembali: 'Dikembalikan lengkap dengan charger original',
    kondisiKembali: 'Baik',
    status: 'Dikembalikan'
  },
  {
    id: 'PJM-001',
    kodeAset: 'AST-003',
    namaAset: 'Proyektor Epson EB-X500',
    kodePeminjam: 'KRY-06',
    namaPeminjam: 'Rina Kusuma',
    divisi: 'Divisi Sales',
    tglPinjam: '2026-10-18',
    estimasiKembali: '2026-10-25',
    tglKembali: '2026-10-25',
    keperluan: 'Presentasi produk tim marketing',
    catatanKembali: 'Kondisi normal, kabel HDMI lengkap',
    kondisiKembali: 'Baik',
    status: 'Dikembalikan'
  }
]

export const usePeminjamanStore = defineStore('peminjaman', () => {
  const asetStore = useAsetStore()

  // 1. State utama daftar transaksi peminjaman
  const daftarPeminjaman = ref([])
  const sudahDimuat = ref(false)

  function simpanKeStorage() {
    localStorage.setItem('simaset_peminjaman', JSON.stringify(daftarPeminjaman.value))
  }

  // 2. Muat data transaksi dari localStorage (atau isi data awal jika belum ada)
  function muatPeminjaman() {
    const tersimpan = localStorage.getItem('simaset_peminjaman')
    if (tersimpan) {
      daftarPeminjaman.value = JSON.parse(tersimpan)
    } else {
      daftarPeminjaman.value = dataAwalPeminjaman
      simpanKeStorage()
    }
    sudahDimuat.value = true
  }

  if (!sudahDimuat.value) {
    muatPeminjaman()
  }

  // 3. Getters ringkasan transaksi
  const totalTransaksi = computed(() => daftarPeminjaman.value.length)
  const jumlahSedangDipinjam = computed(
    () => daftarPeminjaman.value.filter((p) => p.status === 'Dipinjamkan').length
  )
  const jumlahDikembalikan = computed(
    () => daftarPeminjaman.value.filter((p) => p.status === 'Dikembalikan').length
  )

  // 4. Helper riwayat per aset, peminjaman/maintenance aktif per aset, & riwayat per karyawan
  function riwayatPerAset(kodeAset) {
    const target = normalisasiTeks(kodeAset)
    return daftarPeminjaman.value.filter((p) => normalisasiTeks(p.kodeAset) === target)
  }

  function peminjamanAktifByAset(kodeAset) {
    const target = normalisasiTeks(kodeAset)
    return (
      daftarPeminjaman.value.find(
        (p) => normalisasiTeks(p.kodeAset) === target && p.status === 'Dipinjamkan'
      ) || null
    )
  }

  function maintenanceAktifByAset(kodeAset, namaAset = '') {
    const target = normalisasiTeks(kodeAset)
    const targetNama = normalisasiTeks(namaAset)
    return (
      daftarPeminjaman.value.find((p) => {
        const cocokKode = normalisasiTeks(p.kodeAset) === target
        const cocokNama = !targetNama || normalisasiTeks(p.namaAset) === targetNama
        return cocokKode && cocokNama && (p.status === 'Maintenance' || p.isMaintenance) && !p.tglKembali
      }) || null
    )
  }

  function riwayatPerKaryawan(kodeKaryawan, namaKaryawan = '') {
    const kodeTarget = normalisasiTeks(kodeKaryawan)
    const namaTarget = normalisasiTeks(namaKaryawan)

    return daftarPeminjaman.value.filter((p) => {
      if (p.isMaintenance || p.kodePeminjam === 'MAINTENANCE') return false

      const kodeItem = normalisasiTeks(p.kodePeminjam)
      const namaItem = normalisasiTeks(p.namaPeminjam)

      if (kodeTarget && kodeItem && kodeItem !== '-' && kodeItem !== 'manual') {
        return kodeItem === kodeTarget
      }

      return Boolean(namaTarget && namaItem === namaTarget)
    })
  }

  function peminjamanAktifByKaryawan(kodeKaryawan, namaKaryawan = '') {
    return riwayatPerKaryawan(kodeKaryawan, namaKaryawan).filter(
      (p) => p.status === 'Dipinjamkan'
    )
  }

  // Cek kuota peminjaman aktif karyawan terhadap batas maksimal
  function cekKuotaKaryawan(kodeKaryawan, namaKaryawan = '') {
    const daftarAktif = peminjamanAktifByKaryawan(kodeKaryawan, namaKaryawan)
    const jumlahAktif = daftarAktif.length
    const sisa = Math.max(0, BATAS_MAKSIMAL_PINJAM - jumlahAktif)
    const penuh = jumlahAktif >= BATAS_MAKSIMAL_PINJAM

    return {
      batas: BATAS_MAKSIMAL_PINJAM,
      jumlahAktif,
      sisa,
      penuh,
      daftarAktif
    }
  }

  function buatIdTransaksiOtomatis() {
    const maxAngka = daftarPeminjaman.value.reduce((max, item) => {
      const angka = parseInt(String(item.id || '').replace('PJM-', ''), 10)
      return !isNaN(angka) && angka > max ? angka : max
    }, 0)
    return `PJM-${String(maxAngka + 1).padStart(3, '0')}`
  }

  // Sinkronkan nama & divisi peminjam pada transaksi saat data karyawan diubah
  function sinkronkanKaryawan(dataKaryawan) {
    if (!dataKaryawan) return

    const kodeTarget = normalisasiTeks(dataKaryawan.kode)
    const namaLamaTarget = normalisasiTeks(dataKaryawan.namaLama)
    const namaBaruTarget = normalisasiTeks(dataKaryawan.nama)

    let adaPerubahan = false
    daftarPeminjaman.value = daftarPeminjaman.value.map((item) => {
      const kodeItem = normalisasiTeks(item.kodePeminjam)
      const namaItem = normalisasiTeks(item.namaPeminjam)

      const cocokKode = kodeTarget && kodeItem === kodeTarget
      const cocokNama =
        (namaLamaTarget && namaItem === namaLamaTarget) ||
        (namaBaruTarget && namaItem === namaBaruTarget)

      if (cocokKode || cocokNama) {
        adaPerubahan = true
        return {
          ...item,
          kodePeminjam: dataKaryawan.kode || item.kodePeminjam,
          namaPeminjam: dataKaryawan.nama || item.namaPeminjam,
          divisi: dataKaryawan.divisi || item.divisi
        }
      }
      return item
    })

    if (adaPerubahan) {
      simpanKeStorage()
    }
  }

  // Sinkronkan nama aset pada transaksi saat data aset diubah
  function sinkronkanAset(dataAset) {
    if (!dataAset) return

    const kodeTarget = normalisasiTeks(dataAset.id || dataAset.kodeAset)
    const namaLamaTarget = normalisasiTeks(dataAset.namaLama)
    const namaBaru = String(dataAset.nama || dataAset.namaAset || '').trim()

    if (!namaBaru) return

    let adaPerubahan = false
    daftarPeminjaman.value = daftarPeminjaman.value.map((item) => {
      const kodeItem = normalisasiTeks(item.kodeAset)
      const namaItem = normalisasiTeks(item.namaAset)

      const cocokKode = kodeTarget && kodeItem === kodeTarget
      const cocokNamaLama = namaLamaTarget && namaItem === namaLamaTarget

      if (cocokKode || cocokNamaLama) {
        adaPerubahan = true
        return {
          ...item,
          kodeAset: dataAset.id || dataAset.kodeAset || item.kodeAset,
          namaAset: namaBaru
        }
      }
      return item
    })

    if (adaPerubahan) {
      simpanKeStorage()
    }
  }

  // 5. Action Pinjam Aset (wajib peminjam terdaftar + penjagaan status aset & limit 2 aset)
  function catatPeminjaman(payload) {
    asetStore.muatAset()
    const asetTarget = asetStore.ambilAsetById(payload.kodeAset)

    if (!asetTarget || asetTarget.status !== 'Tersedia') {
      return {
        sukses: false,
        pesan: 'Aset tidak tersedia untuk dipinjam (sedang dipinjam atau dalam perbaikan).'
      }
    }

    const kodePeminjamBersih = String(payload.kodePeminjam || '').trim().toUpperCase()
    if (!kodePeminjamBersih || kodePeminjamBersih === '-' || kodePeminjamBersih === 'MANUAL') {
      return {
        sukses: false,
        pesan: 'Peminjam wajib dipilih dari data karyawan yang terdaftar.'
      }
    }

    const kuota = cekKuotaKaryawan(kodePeminjamBersih, payload.namaPeminjam)
    if (kuota.penuh) {
      const daftarNamaAset = kuota.daftarAktif
        .map((item) => `${item.namaAset} (${item.kodeAset})`)
        .join(', ')
      return {
        sukses: false,
        pesan: `${payload.namaPeminjam.trim()} sudah mencapai batas maksimal ${kuota.batas} peminjaman aktif (${daftarNamaAset}). Kembalikan aset sebelumnya terlebih dahulu.`
      }
    }

    const transaksiBaru = {
      id: buatIdTransaksiOtomatis(),
      kodeAset: asetTarget.id,
      namaAset: asetTarget.nama,
      kodePeminjam: kodePeminjamBersih,
      namaPeminjam: payload.namaPeminjam.trim(),
      divisi: payload.divisi.trim(),
      tglPinjam: payload.tglPinjam || ambilTanggalHariIniLokal(),
      estimasiKembali: payload.estimasiKembali || '-',
      tglKembali: null,
      keperluan: (payload.keperluan || '').trim(),
      catatanKembali: '',
      kondisiKembali: '',
      status: 'Dipinjamkan'
    }

    daftarPeminjaman.value.unshift(transaksiBaru)
    simpanKeStorage()

    asetStore.ubahAset(asetTarget.id, {
      ...asetTarget,
      status: 'Dipinjam'
    })

    return { sukses: true, data: transaksiBaru }
  }

  // 6. Action Kembalikan Aset (otomatis buat log atas nama Admin Peminjaman jika kondisi 'Rusak Berat')
  function kembalikanAset(idTransaksi, catatanKembali = '', kondisiTerbaru = '') {
    const index = daftarPeminjaman.value.findIndex((p) => p.id === idTransaksi)
    if (index === -1) {
      return { sukses: false, pesan: 'Data transaksi peminjaman tidak ditemukan.' }
    }

    const transaksi = daftarPeminjaman.value[index]
    if (transaksi.status === 'Dikembalikan') {
      return { sukses: false, pesan: 'Aset pada transaksi ini sudah dikembalikan.' }
    }

    asetStore.muatAset()
    const asetTarget = asetStore.ambilAsetById(transaksi.kodeAset)
    const kondisiFinal = kondisiTerbaru || (asetTarget ? asetTarget.kondisi : 'Baik')
    const statusSetelahKembali = kondisiFinal === 'Rusak Berat' ? 'Perbaikan' : 'Tersedia'
    const catatanBersih = catatanKembali.trim()
    const hariIni = ambilTanggalHariIniLokal()

    daftarPeminjaman.value[index] = {
      ...transaksi,
      tglKembali: hariIni,
      catatanKembali: catatanBersih || 'Dikembalikan dalam kondisi baik',
      catatanPengembalian: catatanBersih || 'Dikembalikan dalam kondisi baik',
      kondisiKembali: kondisiFinal,
      status: 'Dikembalikan'
    }

    // Tahap 1: Saat baru dikembalikan Rusak Berat, tercatat dari Admin Peminjaman (belum diperbaiki Admin Aset)
    if (statusSetelahKembali === 'Perbaikan') {
      daftarPeminjaman.value.unshift({
        id: `MNT-${Date.now()}`,
        kodeAset: transaksi.kodeAset,
        namaAset: transaksi.namaAset,
        kodePeminjam: 'MAINTENANCE',
        namaPeminjam: 'Admin Peminjaman',
        divisi: 'Menunggu Perbaikan Admin Aset',
        tglPinjam: hariIni,
        estimasiKembali: '',
        tglKembali: '',
        keperluan: catatanBersih
          ? `Dilaporkan rusak berat (${catatanBersih})`
          : 'Dilaporkan rusak berat (menunggu diperbaiki Admin Aset)',
        catatanPengembalian: '',
        kondisiAwal: 'Rusak Berat',
        isMaintenance: true,
        status: 'Maintenance'
      })
    }

    simpanKeStorage()

    if (asetTarget) {
      asetStore.ubahAset(asetTarget.id, {
        ...asetTarget,
        kondisi: kondisiFinal,
        status: statusSetelahKembali
      })
    }

    return { sukses: true, statusAset: statusSetelahKembali, kondisiKembali: kondisiFinal }
  }

  // 7. Action Perbaikan Aset (Tahap 2: Admin Aset memproses -> cocokkan kode DAN nama aset)
  function mulaiPerbaikanAset(payload) {
    asetStore.muatAset()
    const asetTarget = asetStore.ambilAsetById(payload.kodeAset)

    if (!asetTarget) {
      return { sukses: false, pesan: 'Data aset tidak ditemukan.' }
    }
    if (asetTarget.status === 'Dipinjam') {
      return { sukses: false, pesan: 'Aset sedang dipinjam dan harus dikembalikan terlebih dahulu.' }
    }

    const tglMulai = payload.tglMulai || ambilTanggalHariIniLokal()
    const estimasiSelesai = String(payload.estimasiSelesai || '').trim()
    const catatanPerbaikan = String(payload.catatan || '').trim()
    const targetKode = normalisasiTeks(asetTarget.id)
    const targetNama = normalisasiTeks(asetTarget.nama)
    const kondisiMasuk = asetTarget.kondisi || 'Rusak Berat'

    const indexLogAktif = daftarPeminjaman.value.findIndex(
      (p) =>
        normalisasiTeks(p.kodeAset) === targetKode &&
        normalisasiTeks(p.namaAset) === targetNama &&
        (p.status === 'Maintenance' || p.isMaintenance) &&
        !p.tglKembali
    )

    if (indexLogAktif !== -1) {
      const logLama = daftarPeminjaman.value[indexLogAktif]
      daftarPeminjaman.value[indexLogAktif] = {
        ...logLama,
        namaPeminjam: 'Admin Aset',
        divisi: 'Perbaikan Inventaris',
        tglPinjam: tglMulai,
        estimasiKembali: estimasiSelesai || logLama.estimasiKembali || '-',
        keperluan: catatanPerbaikan || logLama.keperluan,
        kondisiAwal: logLama.kondisiAwal || kondisiMasuk,
        isMaintenance: true,
        status: 'Maintenance'
      }
    } else {
      daftarPeminjaman.value.unshift({
        id: `MNT-${Date.now()}`,
        kodeAset: asetTarget.id,
        namaAset: asetTarget.nama,
        kodePeminjam: 'MAINTENANCE',
        namaPeminjam: 'Admin Aset',
        divisi: 'Perbaikan Inventaris',
        tglPinjam: tglMulai,
        estimasiKembali: estimasiSelesai || '-',
        tglKembali: '',
        keperluan: catatanPerbaikan || 'Sedang dilakukan pengecekan dan perbaikan aset',
        catatanKembali: '',
        catatanPengembalian: '',
        kondisiAwal: kondisiMasuk,
        kondisiKembali: '',
        isMaintenance: true,
        status: 'Maintenance'
      })
    }

    simpanKeStorage()

    if (asetTarget.status !== 'Perbaikan') {
      asetStore.ubahAset(asetTarget.id, {
        ...asetTarget,
        status: 'Perbaikan'
      })
    }

    return { sukses: true }
  }

  // 8. Action Selesai Perbaikan Aset (cocokkan kode DAN nama aset agar tidak menimpa log lama)
  function selesaiPerbaikanAset(kodeAset, catatanSelesai = '', kondisiTerbaru = 'Baik') {
    asetStore.muatAset()
    const asetTarget = asetStore.ambilAsetById(kodeAset)

    if (!asetTarget) {
      return { sukses: false, pesan: 'Data aset tidak ditemukan.' }
    }

    const hariIni = ambilTanggalHariIniLokal()
    const catatanBersih =
      String(catatanSelesai || '').trim() ||
      `Perbaikan selesai, kondisi aset diperbarui menjadi ${kondisiTerbaru}`

    const targetKode = normalisasiTeks(kodeAset)
    const targetNama = normalisasiTeks(asetTarget.nama)
    const indexLogAktif = daftarPeminjaman.value.findIndex(
      (p) =>
        normalisasiTeks(p.kodeAset) === targetKode &&
        normalisasiTeks(p.namaAset) === targetNama &&
        (p.status === 'Maintenance' || p.isMaintenance) &&
        !p.tglKembali
    )

    if (indexLogAktif !== -1) {
      const logLama = daftarPeminjaman.value[indexLogAktif]
      daftarPeminjaman.value[indexLogAktif] = {
        ...logLama,
        namaPeminjam: 'Admin Aset',
        divisi: 'Perbaikan Inventaris',
        tglKembali: hariIni,
        catatanKembali: catatanBersih,
        catatanPengembalian: catatanBersih,
        kondisiAwal: logLama.kondisiAwal || asetTarget.kondisi || 'Rusak Berat',
        kondisiKembali: kondisiTerbaru,
        isMaintenance: true,
        status: 'Dikembalikan'
      }
    } else {
      daftarPeminjaman.value.unshift({
        id: `MNT-${Date.now()}`,
        kodeAset: asetTarget.id,
        namaAset: asetTarget.nama,
        kodePeminjam: 'MAINTENANCE',
        namaPeminjam: 'Admin Aset',
        divisi: 'Perbaikan Inventaris',
        tglPinjam: hariIni,
        estimasiKembali: '-',
        tglKembali: hariIni,
        keperluan: 'Perbaikan & pemeliharaan kondisi aset',
        catatanKembali: catatanBersih,
        catatanPengembalian: catatanBersih,
        kondisiAwal: asetTarget.kondisi || 'Rusak Berat',
        kondisiKembali: kondisiTerbaru,
        isMaintenance: true,
        status: 'Dikembalikan'
      })
    }

    simpanKeStorage()

    asetStore.ubahAset(asetTarget.id, {
      ...asetTarget,
      kondisi: kondisiTerbaru,
      status: 'Tersedia'
    })

    return { sukses: true, kondisiTerbaru }
  }

  return {
    batasMaksimalPinjam: BATAS_MAKSIMAL_PINJAM,
    daftarPeminjaman,
    totalTransaksi,
    jumlahSedangDipinjam,
    jumlahDikembalikan,
    muatPeminjaman,
    riwayatPerAset,
    peminjamanAktifByAset,
    maintenanceAktifByAset,
    riwayatPerKaryawan,
    peminjamanAktifByKaryawan,
    cekKuotaKaryawan,
    sinkronkanKaryawan,
    sinkronkanAset,
    catatPeminjaman,
    kembalikanAset,
    mulaiPerbaikanAset,
    selesaiPerbaikanAset
  }
})