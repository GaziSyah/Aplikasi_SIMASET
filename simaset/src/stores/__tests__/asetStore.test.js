import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, beforeEach } from 'vitest'
import { useAsetStore } from '../asetStore'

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

describe('asetStore', () => {
  it('buatIdOtomatis() menghasilkan ID berikutnya setelah AST-006', () => {
    const store = useAsetStore()
    store.daftarAset = [
      { id: 'AST-001', nama: 'Laptop A', kategori: 'Laptop', lokasi: 'Gudang', kondisi: 'Baik', status: 'Tersedia' },
      { id: 'AST-006', nama: 'Monitor B', kategori: 'Monitor', lokasi: 'Ruang IT', kondisi: 'Baik', status: 'Tersedia' }
    ]

    const idBaru = store.buatIdOtomatis()
    expect(idBaru).toBe('AST-007')
  })

  it('tambahAset() menambah aset ke daftarAset dan menyimpannya ke localStorage', () => {
    const store = useAsetStore()
    const asetBaru = {
      id: 'AST-007',
      nama: 'MacBook Pro',
      kategori: 'Laptop',
      lokasi: 'Ruang IT, Lantai 2',
      kondisi: 'Sangat Baik',
      status: 'Tersedia'
    }

    store.tambahAset(asetBaru)

    expect(store.daftarAset.some((a) => a.id === 'AST-007')).toBe(true)
    const tersimpan = localStorage.getItem('simaset_aset')
    expect(tersimpan).toBeDefined()
    expect(tersimpan).toContain('AST-007')
    expect(tersimpan).toContain('MacBook Pro')
  })

  it('hapusAset() menghapus aset target dan tidak menghapus aset lain', () => {
    const store = useAsetStore()
    store.daftarAset = [
      { id: 'AST-001', nama: 'Aset Satu', kategori: 'Laptop', lokasi: 'Gudang', kondisi: 'Baik', status: 'Tersedia' },
      { id: 'AST-002', nama: 'Aset Dua', kategori: 'Elektronik', lokasi: 'Gudang', kondisi: 'Baik', status: 'Tersedia' }
    ]

    store.hapusAset('AST-001')

    expect(store.daftarAset.some((a) => a.id === 'AST-001')).toBe(false)
    expect(store.daftarAset.some((a) => a.id === 'AST-002')).toBe(true)
  })

  it('jumlahTersedia, jumlahDipinjam, dan jumlahPerbaikan menghitung sesuai data', () => {
    const store = useAsetStore()
    store.daftarAset = [
      { id: 'AST-001', nama: 'Aset 1', kategori: 'Laptop', lokasi: 'Gudang', kondisi: 'Baik', status: 'Tersedia' },
      { id: 'AST-002', nama: 'Aset 2', kategori: 'Laptop', lokasi: 'Gudang', kondisi: 'Baik', status: 'Tersedia' },
      { id: 'AST-003', nama: 'Aset 3', kategori: 'Laptop', lokasi: 'Gudang', kondisi: 'Baik', status: 'Dipinjam' },
      { id: 'AST-004', nama: 'Aset 4', kategori: 'Laptop', lokasi: 'Gudang', kondisi: 'Rusak Berat', status: 'Perbaikan' }
    ]

    expect(store.jumlahTersedia).toBe(2)
    expect(store.jumlahDipinjam).toBe(1)
    expect(store.jumlahPerbaikan).toBe(1)
  })
})