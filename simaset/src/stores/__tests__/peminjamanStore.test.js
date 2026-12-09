import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, beforeEach } from 'vitest'
import { useAsetStore } from '../asetStore'
import { usePeminjamanStore } from '../peminjamanStore'

function buatStorageTiruan() {
  let data = {}
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null
    },
    setItem(key, value) {
      data[key] = String(value)
    },
    removeItem(key) {
      delete data[key]
    },
    clear() {
      data = {}
    }
  }
}

beforeEach(() => {
  globalThis.localStorage = buatStorageTiruan()
  setActivePinia(createPinia())
  localStorage.clear()
})

describe('peminjamanStore (lintas store dengan asetStore)', () => {
  it('catatPeminjaman() mencatat transaksi dan otomatis mengubah status aset di asetStore menjadi Dipinjam', () => {
    const asetStore = useAsetStore()
    const peminjamanStore = usePeminjamanStore()

    // Pastikan AST-001 awalnya Tersedia di asetStore
    const asetAwal = asetStore.ambilAsetById('AST-001')
    expect(asetAwal.status).toBe('Tersedia')

    const hasil = peminjamanStore.catatPeminjaman({
      kodeAset: 'AST-001',
      kodePeminjam: 'KRY-03',
      namaPeminjam: 'Mariana Budy',
      divisi: 'Divisi Keuangan',
      tglPinjam: '2026-12-09',
      estimasiKembali: '2026-12-12',
      keperluan: 'Audit bulanan'
    })

    // 1. Cek di peminjamanStore
    expect(hasil.sukses).toBe(true)
    expect(peminjamanStore.daftarPeminjaman[0].kodeAset).toBe('AST-001')
    expect(peminjamanStore.daftarPeminjaman[0].status).toBe('Dipinjamkan')

    // 2. Cek lintas store di asetStore: status AST-001 harus ikut berubah jadi 'Dipinjam'
    const asetSetelahDipinjam = asetStore.ambilAsetById('AST-001')
    expect(asetSetelahDipinjam.status).toBe('Dipinjam')
  })

  it('kembalikanAset() memperbarui transaksi dan otomatis mengembalikan status aset di asetStore menjadi Tersedia', () => {
    const asetStore = useAsetStore()
    const peminjamanStore = usePeminjamanStore()

    // Data awal: PJM-003 meminjam AST-002 yang statusnya 'Dipinjam'
    expect(asetStore.ambilAsetById('AST-002').status).toBe('Dipinjam')

    const hasil = peminjamanStore.kembalikanAset('PJM-003', 'Dikembalikan mulus', 'Baik')

    // 1. Cek di peminjamanStore
    expect(hasil.sukses).toBe(true)
    const transaksi = peminjamanStore.daftarPeminjaman.find((p) => p.id === 'PJM-003')
    expect(transaksi.status).toBe('Dikembalikan')

    // 2. Cek lintas store di asetStore: status AST-002 harus balik jadi 'Tersedia'
    const asetSetelahKembali = asetStore.ambilAsetById('AST-002')
    expect(asetSetelahKembali.status).toBe('Tersedia')
  })
})