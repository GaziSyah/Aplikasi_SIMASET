export function useFormat() {
  // Format tanggal YYYY-MM-DD menjadi tampilan Indonesia (contoh: 3 Des 2026)
  function formatTanggal(tgl) {
    if (!tgl || tgl === '-') return '-'
    const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    const bagian = String(tgl).split('-')
    if (bagian.length !== 3) return tgl
    const namaBulan = bulan[parseInt(bagian[1], 10) - 1] || bagian[1]
    return `${parseInt(bagian[2], 10)} ${namaBulan} ${bagian[0]}`
  }

  // Warna badge pill berdasarkan status aset atau status peminjaman
  function warnaStatus(status) {
    if (status === 'Tersedia' || status === 'Dikembalikan' || status === 'Selesai') {
      return 'status-pill--green'
    }
    if (status === 'Dipinjam' || status === 'Dipinjamkan') {
      return 'status-pill--yellow'
    }
    return 'status-pill--red'
  }

  // Label teks status yang ramah dibaca pengguna
  function labelStatus(status) {
    return status === 'Perbaikan' ? 'Maintenance' : status
  }

  return {
    formatTanggal,
    warnaStatus,
    labelStatus
  }
}