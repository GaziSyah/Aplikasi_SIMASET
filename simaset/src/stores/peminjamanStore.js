import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useAsetStore } from './asetStore'

// Data awal transaksi peminjaman (konsisten dengan status awal asetStore: AST-002 sedang Dipinjam)
const dataAwalPeminjaman = [
  {
    id: 'PJM-003',
    kodeAset: 'AST-002',
    namaAset: 'Dell Latitude 5430',
    kodePeminjam: 'KRY-04',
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
    kodePeminjam: 'KRY-03',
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
    kodePeminjam: 'KRY-05',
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

  // 4. Helper riwayat per aset & peminjaman aktif
  function riwayatPerAset(kodeAset) {
    return daftarPeminjaman.value.filter(
      (p) => p.kodeAset.toLowerCase() === String(kodeAset).toLowerCase()
    )
  }

  function peminjamanAktifByAset(kodeAset) {
    return (
      daftarPeminjaman.value.find(
        (p) =>
          p.kodeAset.toLowerCase() === String(kodeAset).toLowerCase() &&
          p.status === 'Dipinjamkan'
      ) || null
    )
  }

  function buatIdTransaksiOtomatis() {
    const maxAngka = daftarPeminjaman.value.reduce((max, item) => {
      const angka = parseInt(item.id.replace('PJM-', ''), 10)
      return !isNaN(angka) && angka > max ? angka : max
    }, 0)
    return `PJM-${String(maxAngka + 1).padStart(3, '0')}`
  }

  // Sinkronkan nama & divisi peminjam pada transaksi saat data karyawan
  function sinkronkanKaryawan(dataKaryawan) {
    if (!dataKaryawan) return

    const kodeTarget = String(dataKaryawan.kode || '').trim().toLowerCase()
    const namaLamaTarget = String(dataKaryawan.namaLama || '').trim().toLowerCase()
    const namaBaruTarget = String(dataKaryawan.nama || '').trim().toLowerCase()

    let adaPerubahan = false
    daftarPeminjaman.value = daftarPeminjaman.value.map((item) => {
      const kodeItem = String(item.kodePeminjam || '').trim().toLowerCase()
      const namaItem = String(item.namaPeminjam || '').trim().toLowerCase()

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

  // Sinkronkan nama aset pada transaksi saat data aset
  function sinkronkanAset(dataAset) {
    if (!dataAset) return

    const kodeTarget = String(dataAset.id || dataAset.kodeAset || '').trim().toLowerCase()
    const namaLamaTarget = String(dataAset.namaLama || '').trim().toLowerCase()
    const namaBaru = String(dataAset.nama || dataAset.namaAset || '').trim()

    if (!namaBaru) return

    let adaPerubahan = false
    daftarPeminjaman.value = daftarPeminjaman.value.map((item) => {
      const kodeItem = String(item.kodeAset || '').trim().toLowerCase()
      const namaItem = String(item.namaAset || '').trim().toLowerCase()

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

  // 5. Action Pinjam Aset (dilengkapi penjagaan ganda agar aset non-Tersedia tidak bisa dipinjam)
  function catatPeminjaman(payload) {
    asetStore.muatAset()
    const asetTarget = asetStore.ambilAsetById(payload.kodeAset)

    if (!asetTarget || asetTarget.status !== 'Tersedia') {
      return { sukses: false, pesan: 'Aset tidak tersedia untuk dipinjam.' }
    }

    const transaksiBaru = {
      id: buatIdTransaksiOtomatis(),
      kodeAset: asetTarget.id,
      namaAset: asetTarget.nama,
      kodePeminjam: payload.kodePeminjam || '-',
      namaPeminjam: payload.namaPeminjam.trim(),
      divisi: payload.divisi.trim(),
      tglPinjam: payload.tglPinjam,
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

  // 6. Action Kembalikan Aset (otomatis masuk Maintenance jika kondisi saat kembali 'Rusak Berat')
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

    const hariIni = new Date().toISOString().slice(0, 10)
    daftarPeminjaman.value[index] = {
      ...transaksi,
      tglKembali: hariIni,
      catatanKembali: catatanKembali.trim() || 'Dikembalikan dalam kondisi baik',
      kondisiKembali: kondisiFinal,
      status: 'Dikembalikan'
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

  return {
    daftarPeminjaman,
    totalTransaksi,
    jumlahSedangDipinjam,
    jumlahDikembalikan,
    muatPeminjaman,
    riwayatPerAset,
    peminjamanAktifByAset,
    sinkronkanKaryawan,
    sinkronkanAset,
    catatPeminjaman,
    kembalikanAset
  }
})