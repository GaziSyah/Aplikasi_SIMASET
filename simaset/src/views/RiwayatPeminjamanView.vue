<template>
  <div class="page-section">
    <!-- Header Judul & Tombol Catat Peminjaman (Sesuai Figma Frame 4) -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Riwayat Peminjaman</h2>
        <p class="page-subtitle">Pantau seluruh transaksi peminjaman dan pengembalian aset</p>
      </div>
      <DsButton
        v-if="bisaKelolaTransaksi"
        variant="primary"
        size="medium"
        @click="bukaModalPinjam"
      >
        + Catat Peminjaman
      </DsButton>
    </div>

    <!-- Notifikasi Sukses Transaksi -->
    <div
      v-if="pesanSukses"
      class="status-pill status-pill--green"
      style="border-radius:8px; padding:10px 14px;"
    >
      {{ pesanSukses }}
    </div>

    <!-- Bar Pencarian & Filter Status -->
    <div class="filter-bar">
      <div class="filter-search">
        <DsInput v-model="kataKunci" placeholder="Cari peminjam / aset / keperluan / catatan . . ." />
      </div>
      <div class="filter-select-row">
        <div class="filter-select">
          <DsSelect v-model="filterStatus" :options="opsiFilterStatus" />
        </div>
        <button
          v-if="adaFilterAktif"
          type="button"
          class="btn-reset-hp"
          @click="resetFilter"
        >
          Reset
        </button>
      </div>
    </div>

    <!-- Kartu Tabel Riwayat Transaksi -->
    <DsCard variant="outlined" class="table-card">
      <!-- State 1: Loading -->
      <div v-if="isLoading" class="loading-state">
        <p>Memuat riwayat peminjaman...</p>
      </div>

      <!-- State 2: Empty State Informatif -->
      <div v-else-if="transaksiTersaring.length === 0" class="loading-state">
        <p class="font-semibold" style="color:#0f172a; margin-bottom:6px;">
          {{
            peminjamanStore.daftarPeminjaman.length === 0
              ? 'Belum ada transaksi peminjaman'
              : 'Transaksi tidak ditemukan'
          }}
        </p>
        <p style="margin-bottom:14px;">
          {{
            peminjamanStore.daftarPeminjaman.length === 0
              ? 'Catat peminjaman aset pertama untuk mulai memantau sirkulasi inventaris.'
              : `Tidak ada transaksi yang cocok dengan pencarian "${kataKunci}" atau status "${filterStatus}".`
          }}
        </p>
        <div style="display:flex; justify-content:center; gap:8px;">
          <DsButton
            v-if="peminjamanStore.daftarPeminjaman.length > 0"
            variant="secondary"
            size="small"
            @click="resetFilter"
          >
            Reset Filter
          </DsButton>
          <DsButton
            v-if="bisaKelolaTransaksi"
            variant="primary"
            size="small"
            @click="bukaModalPinjam"
          >
            + Catat Peminjaman
          </DsButton>
        </div>
      </div>

      <!-- State 3: Tabel Transaksi + Paginasi -->
      <div v-else>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ASET</th>
                <th>PEMINJAM &amp; CATATAN</th>
                <th>TGL PINJAM</th>
                <th>TGL KEMBALI</th>
                <th>STATUS</th>
                <th>AKSI</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in transaksiPerHalaman" :key="item.id">
                <td>
                  <div class="aset-item-cell">
                    <div class="aset-thumb-box"></div>
                    <div>
                      <div class="font-semibold" style="color:#0f172a;">{{ item.namaAset }}</div>
                      <div style="font-size:0.76rem; color:#94a3b8;">{{ item.kodeAset }}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="font-semibold" style="color:#0f172a;">{{ item.namaPeminjam }}</div>
                  <div style="font-size:0.76rem; color:#94a3b8;">{{ item.divisi }}</div>
                  <div
                    v-if="item.keperluan || (item.status === 'Dikembalikan' && ambilCatatanKembali(item))"
                    :class="[
                      'riwayat-note-group',
                      item.keperluan && item.status === 'Dikembalikan' && ambilCatatanKembali(item)
                        ? 'riwayat-note-group--2col'
                        : ''
                    ]"
                  >
                    <div
                      v-if="item.keperluan"
                      :class="[
                        'riwayat-note',
                        isLogMaintenance(item) ? 'riwayat-note--danger' : 'riwayat-note--pinjam'
                      ]"
                    >
                      <strong>{{ isLogMaintenance(item) ? 'Maintenance:' : 'Keperluan:' }}</strong>
                      {{ item.keperluan }}
                    </div>
                    <div
                      v-if="item.status === 'Dikembalikan' && ambilCatatanKembali(item)"
                      :class="[
                        'riwayat-note',
                        isCatatanRusak(ambilCatatanKembali(item))
                          ? 'riwayat-note--danger'
                          : 'riwayat-note--kembali'
                      ]"
                    >
                      <strong>Catatan Kembali:</strong> {{ ambilCatatanKembali(item) }}
                    </div>
                  </div>
                </td>
                <td class="text-nowrap" style="color:#64748b;">
                  {{ formatTanggal(item.tglPinjam) }}
                </td>
                <td class="text-nowrap" style="color:#64748b;">
                  {{ item.tglKembali ? formatTanggal(item.tglKembali) : '-' }}
                </td>
                <td class="text-nowrap">
                  <span
                    :class="[
                      'status-pill',
                      item.status === 'Maintenance'
                        ? 'status-pill--red'
                        : warnaStatus(item.status)
                    ]"
                  >
                    • {{ item.status }}
                  </span>
                </td>
                <td class="text-nowrap">
                  <div class="aksi-group">
                    <button
                      v-if="bisaKelolaTransaksi && item.status === 'Dipinjamkan'"
                      type="button"
                      class="action-return"
                      @click="bukaModalKembali(item)"
                    >
                      Kembalikan
                    </button>
                    <button
                      type="button"
                      class="action-link"
                      @click="router.push(`/aset/${item.kodeAset}`)"
                    >
                      Detail -&gt;
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <DsPagination
          v-model:currentPage="halamanAktif"
          :totalItems="transaksiTersaring.length"
          :perPage="itemPerHalaman"
          labelItem="transaksi"
        />
      </div>
    </DsCard>

    <!-- MODAL 1: Catat Peminjaman Aset (Sesuai Figma Frame 6) -->
    <DsModal
      v-model="modalPinjamTerbuka"
      title="Catat Peminjaman Aset"
      subtitle="Isi data peminjam dan tanggal peminjaman aset di bawah ini"
    >
      <form class="form-stack" @submit.prevent="simpanPeminjaman">
        <div v-if="errorModal" class="alert-error">{{ errorModal }}</div>

        <div>
          <DsInput
            v-model="formPinjam.inputAset"
            label="Pilih Aset"
            list="list-aset-tersedia"
            placeholder="Ketik nama / kode aset yang tersedia . . ."
          />
          <datalist id="list-aset-tersedia">
            <option
              v-for="a in daftarAsetTersedia"
              :key="a.id"
              :value="`${a.id} - ${a.nama}`"
            >
              {{ a.kategori }} • {{ a.lokasi }}
            </option>
          </datalist>
        </div>

        <div class="form-row-2">
          <div>
            <DsInput
              v-model="formPinjam.namaPeminjam"
              label="Nama Peminjam"
              list="list-karyawan-riwayat"
              placeholder="Ketik nama / pilih karyawan . . ."
            />
            <datalist id="list-karyawan-riwayat">
              <option
                v-for="k in daftarKaryawan"
                :key="k.kode"
                :value="`${k.nama} (${k.kode})`"
              >
                {{ k.divisi }}
              </option>
            </datalist>
          </div>
          <DsInput
            v-model="formPinjam.divisi"
            label="Divisi / Departemen"
            placeholder="Otomatis / ketik divisi"
          />
        </div>

        <div class="form-row-2">
          <DsInput
            v-model="formPinjam.tglPinjam"
            label="Tanggal Pinjam"
            type="date"
          />
          <DsInput
            v-model="formPinjam.estimasiKembali"
            label="Estimasi Kembali"
            type="date"
            :min="formPinjam.tglPinjam"
          />
        </div>

        <div class="form-field">
          <label class="form-label">Keperluan Pinjam</label>
          <textarea
            v-model="formPinjam.keperluan"
            rows="3"
            class="form-textarea"
            placeholder="Tuliskan keperluan peminjaman aset . . ."
          ></textarea>
        </div>

        <div class="form-actions">
          <DsButton type="button" variant="secondary" size="medium" @click="modalPinjamTerbuka = false">
            Batal
          </DsButton>
          <DsButton type="submit" variant="primary" size="medium">
            Simpan Peminjaman
          </DsButton>
        </div>
      </form>
    </DsModal>

    <!-- MODAL 2: Konfirmasi Pengembalian Aset -->
    <DsModal
      v-model="modalKembaliTerbuka"
      title="Konfirmasi Pengembalian Aset"
      subtitle="Pastikan kondisi fisik dan kelengkapan aset sebelum menandai dikembalikan"
    >
      <form v-if="transaksiDipilih" class="form-stack" @submit.prevent="simpanPengembalian">
        <div class="ringkasan-pinjam-box">
          <div><strong>Aset:</strong> {{ transaksiDipilih.namaAset }} ({{ transaksiDipilih.kodeAset }})</div>
          <div><strong>Peminjam:</strong> {{ transaksiDipilih.namaPeminjam }} ({{ transaksiDipilih.divisi }})</div>
          <div><strong>Tanggal Pinjam:</strong> {{ formatTanggal(transaksiDipilih.tglPinjam) }}</div>
          <div v-if="transaksiDipilih.keperluan">
            <strong>Keperluan Pinjam:</strong> {{ transaksiDipilih.keperluan }}
          </div>
        </div>

        <DsSelect
          v-model="formKembali.kondisi"
          label="Kondisi Fisik Saat Dikembalikan"
          :options="opsiKondisi"
        />

        <div class="form-field">
          <label class="form-label">Catatan Pengembalian</label>
          <textarea
            v-model="formKembali.catatan"
            rows="3"
            class="form-textarea"
            placeholder="Contoh: Dikembalikan lengkap beserta charger dan tas..."
          ></textarea>
        </div>

        <div class="form-actions">
          <DsButton type="button" variant="secondary" size="medium" @click="modalKembaliTerbuka = false">
            Batal
          </DsButton>
          <DsButton type="submit" variant="success" size="medium">
            Tandai Dikembalikan
          </DsButton>
        </div>
      </form>
    </DsModal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAsetStore } from '../stores/asetStore'
import { usePeminjamanStore } from '../stores/peminjamanStore'
import { useKaryawan } from '../composables/useKaryawan'
import { useFormat } from '../composables/useFormat'
import DsButton from '../components/Ds/DsButton.vue'
import DsCard from '../components/Ds/DsCard.vue'
import DsInput from '../components/Ds/DsInput.vue'
import DsSelect from '../components/Ds/DsSelect.vue'
import DsModal from '../components/Ds/DsModal.vue'
import DsPagination from '../components/Ds/DsPagination.vue'

// 1. Inisialisasi router, Pinia store, & composables
const router = useRouter()
const asetStore = useAsetStore()
const peminjamanStore = usePeminjamanStore()
const { daftarKaryawan, muatKaryawan } = useKaryawan()
const { formatTanggal, warnaStatus } = useFormat()

// Helper aman membaca catatan pengembalian & deteksi maintenance
function ambilCatatanKembali(item) {
  if (!item) return ''
  return (item.catatanPengembalian || item.catatanKembali || item.catatan || '').trim()
}

function isLogMaintenance(item) {
  return Boolean(item?.isMaintenance || item?.status === 'Maintenance' || item?.kodePeminjam === 'MAINTENANCE')
}

function isCatatanRusak(teks) {
  return /rusak|cacat|perbaik|maintenance/i.test(String(teks || ''))
}

// 2. Cek hak akses role user login (Admin & Superadmin bisa catat peminjaman & pengembalian)
const bisaKelolaTransaksi = computed(() => {
  const raw = sessionStorage.getItem('simaset_user')
  const user = raw ? JSON.parse(raw) : null
  return user && ['superadmin', 'admin'].includes(user.role)
})

// 3. State filter, pencarian, paginasi, dan modal
const isLoading = ref(true)
const kataKunci = ref('')
const filterStatus = ref('Semua')
const halamanAktif = ref(1)
const itemPerHalaman = 5

const adaFilterAktif = computed(
  () => Boolean(kataKunci.value.trim()) || filterStatus.value !== 'Semua'
)

const pesanSukses = ref('')
const errorModal = ref('')
const modalPinjamTerbuka = ref(false)
const modalKembaliTerbuka = ref(false)
const transaksiDipilih = ref(null)

// 4. Muat seluruh store saat halaman dibuka
onMounted(() => {
  setTimeout(() => {
    asetStore.muatAset()
    peminjamanStore.muatPeminjaman()
    muatKaryawan()
    isLoading.value = false
  }, 250)
})

// 5. Opsi dropdown filter status & kondisi aset
const opsiFilterStatus = [
  { value: 'Semua', label: 'Status: Semua' },
  { value: 'Dipinjamkan', label: 'Status: Dipinjamkan' },
  { value: 'Dikembalikan', label: 'Status: Dikembalikan' },
  { value: 'Maintenance', label: 'Status: Maintenance' }
]

const opsiKondisi = [
  { value: 'Sangat Baik', label: 'Sangat Baik' },
  { value: 'Baik', label: 'Baik' },
  { value: 'Rusak Ringan', label: 'Rusak Ringan' },
  { value: 'Rusak Berat', label: 'Rusak Berat' }
]

// 6. Daftar aset berstatus 'Tersedia' untuk saran autocomplete
const daftarAsetTersedia = computed(() =>
  asetStore.daftarAset.filter((a) => a.status === 'Tersedia')
)

// 7. State Form Modal Peminjaman & Pengembalian (aset & peminjam sama-sama bisa diketik/dipilih)
const formPinjam = reactive({
  inputAset: '',
  kodeAset: '',
  namaPeminjam: '',
  kodeKaryawan: '',
  divisi: '',
  tglPinjam: '',
  estimasiKembali: '',
  keperluan: ''
})

const formKembali = reactive({
  kondisi: 'Baik',
  catatan: ''
})

// Cocokkan input aset ke daftarAset di store (menerima format "AST-001 - Nama", "AST-001", atau "Nama")
function cariAsetDariInput(teksInput) {
  const bersih = teksInput.trim().toLowerCase()
  if (!bersih) return null
  return (
    asetStore.daftarAset.find(
      (a) =>
        `${a.id} - ${a.nama}`.toLowerCase() === bersih ||
        a.id.toLowerCase() === bersih ||
        a.nama.toLowerCase() === bersih
    ) || null
  )
}

watch(
  () => formPinjam.inputAset,
  (nilaiBaru) => {
    const cocok = cariAsetDariInput(nilaiBaru)
    formPinjam.kodeAset = cocok ? cocok.id : ''
  }
)

// Cocokkan input nama peminjam ke daftarKaryawan (jika cocok otomatis isi kode & divisi)
function cariKaryawanDariInput(teksInput) {
  const bersih = teksInput.trim().toLowerCase()
  if (!bersih) return null
  return (
    daftarKaryawan.value.find(
      (k) =>
        `${k.nama} (${k.kode})`.toLowerCase() === bersih ||
        k.nama.toLowerCase() === bersih ||
        k.kode.toLowerCase() === bersih
    ) || null
  )
}

watch(
  () => formPinjam.namaPeminjam,
  (nilaiBaru) => {
    const cocok = cariKaryawanDariInput(nilaiBaru)
    if (cocok) {
      formPinjam.kodeKaryawan = cocok.kode
      formPinjam.divisi = cocok.divisi
    } else {
      formPinjam.kodeKaryawan = ''
    }
  }
)

// 8. Filter & Paginasi Reaktif dari peminjamanStore (mencakup pencarian keperluan & catatan)
const transaksiTersaring = computed(() => {
  const query = kataKunci.value.trim().toLowerCase()
  return peminjamanStore.daftarPeminjaman.filter((item) => {
    const tglPinjamTampil = formatTanggal(item.tglPinjam).toLowerCase()
    const tglKembaliTampil = item.tglKembali
      ? formatTanggal(item.tglKembali).toLowerCase()
      : ''

    const cocokCari =
      item.namaPeminjam.toLowerCase().includes(query) ||
      item.namaAset.toLowerCase().includes(query) ||
      item.kodeAset.toLowerCase().includes(query) ||
      item.divisi.toLowerCase().includes(query) ||
      String(item.keperluan || '').toLowerCase().includes(query) ||
      ambilCatatanKembali(item).toLowerCase().includes(query) ||
      String(item.tglPinjam || '').toLowerCase().includes(query) ||
      String(item.tglKembali || '').toLowerCase().includes(query) ||
      tglPinjamTampil.includes(query) ||
      tglKembaliTampil.includes(query)

    const cocokStatus = filterStatus.value === 'Semua' || item.status === filterStatus.value
    return cocokCari && cocokStatus
  })
})

watch([kataKunci, filterStatus], () => {
  halamanAktif.value = 1
})

const transaksiPerHalaman = computed(() => {
  const mulai = (halamanAktif.value - 1) * itemPerHalaman
  return transaksiTersaring.value.slice(mulai, mulai + itemPerHalaman)
})

function resetFilter() {
  kataKunci.value = ''
  filterStatus.value = 'Semua'
}

// 9. Buka Modal Catat Peminjaman dengan state reset bersih
function bukaModalPinjam() {
  errorModal.value = ''
  pesanSukses.value = ''
  const hariIni = new Date().toISOString().slice(0, 10)
  Object.assign(formPinjam, {
    inputAset: '',
    kodeAset: '',
    namaPeminjam: '',
    kodeKaryawan: '',
    divisi: '',
    tglPinjam: hariIni,
    estimasiKembali: '',
    keperluan: ''
  })
  modalPinjamTerbuka.value = true
}

function simpanPeminjaman() {
  errorModal.value = ''
  if (!formPinjam.inputAset.trim()) {
    errorModal.value = 'Silakan ketik atau pilih aset yang akan dipinjam.'
    return
  }

  const asetDipilih = cariAsetDariInput(formPinjam.inputAset)
  if (!asetDipilih) {
    errorModal.value = `Aset "${formPinjam.inputAset}" tidak ditemukan. Pilih aset dari daftar saran.`
    return
  }
  if (asetDipilih.status !== 'Tersedia') {
    errorModal.value = `Aset ${asetDipilih.nama} (${asetDipilih.id}) sedang berstatus ${asetDipilih.status} dan tidak dapat dipinjamkan.`
    return
  }

  const namaInput = formPinjam.namaPeminjam.trim()
  if (!namaInput) {
    errorModal.value = 'Nama peminjam wajib diisi atau dipilih.'
    return
  }
  if (!formPinjam.tglPinjam) {
    errorModal.value = 'Tanggal pinjam wajib diisi.'
    return
  }
  if (formPinjam.estimasiKembali && formPinjam.estimasiKembali < formPinjam.tglPinjam) {
    errorModal.value = 'Tanggal estimasi kembali tidak boleh lebih awal dari tanggal pinjam.'
    return
  }

  const karyawan = cariKaryawanDariInput(namaInput)
  const namaFinal = karyawan ? karyawan.nama : namaInput
  const divisiFinal = formPinjam.divisi.trim() || (karyawan ? karyawan.divisi : '-')

  const hasil = peminjamanStore.catatPeminjaman({
    kodeAset: asetDipilih.id,
    kodePeminjam: karyawan ? karyawan.kode : 'MANUAL',
    namaPeminjam: namaFinal,
    divisi: divisiFinal,
    tglPinjam: formPinjam.tglPinjam,
    estimasiKembali: formPinjam.estimasiKembali,
    keperluan: formPinjam.keperluan.trim()
  })

  if (!hasil.sukses) {
    errorModal.value = hasil.pesan
    return
  }

  modalPinjamTerbuka.value = false
  pesanSukses.value = `Peminjaman ${hasil.data.namaAset} oleh ${hasil.data.namaPeminjam} berhasil dicatat.`
}

// 10. Buka Modal Konfirmasi Pengembalian dari tabel Riwayat
function bukaModalKembali(transaksi) {
  pesanSukses.value = ''
  transaksiDipilih.value = transaksi
  const asetTerkait = asetStore.ambilAsetById(transaksi.kodeAset)
  formKembali.kondisi = asetTerkait ? asetTerkait.kondisi : 'Baik'
  formKembali.catatan = ''
  modalKembaliTerbuka.value = true
}

function simpanPengembalian() {
  if (!transaksiDipilih.value) return
  const catatanBersih = formKembali.catatan.trim()
  const hasil = peminjamanStore.kembalikanAset(
    transaksiDipilih.value.id,
    catatanBersih,
    formKembali.kondisi
  )
  if (hasil.sukses) {
    if (catatanBersih && !ambilCatatanKembali(transaksiDipilih.value)) {
      transaksiDipilih.value.catatanPengembalian = catatanBersih
    }

    // Jika dikembalikan Rusak Berat, otomatis buat log Maintenance merah juga
    if (hasil.statusAset === 'Perbaikan') {
      const hariIni = new Date().toISOString().slice(0, 10)
      peminjamanStore.daftarPeminjaman.unshift({
        id: `MNT-${Date.now()}`,
        kodeAset: transaksiDipilih.value.kodeAset,
        namaAset: transaksiDipilih.value.namaAset,
        kodePeminjam: 'MAINTENANCE',
        namaPeminjam: 'Tim Maintenance / IT',
        divisi: 'Perbaikan Inventaris',
        tglPinjam: hariIni,
        estimasiKembali: '',
        tglKembali: '',
        keperluan: catatanBersih
          ? `Barang rusak dan lagi diperbaiki (${catatanBersih})`
          : 'Barang rusak dan lagi diperbaiki',
        catatanPengembalian: '',
        isMaintenance: true,
        status: 'Maintenance'
      })
    }

    localStorage.setItem(
      'simaset_peminjaman',
      JSON.stringify(peminjamanStore.daftarPeminjaman)
    )
    modalKembaliTerbuka.value = false
    pesanSukses.value =
      hasil.statusAset === 'Perbaikan'
        ? `Aset ${transaksiDipilih.value.namaAset} (${transaksiDipilih.value.kodeAset}) dikembalikan dengan kondisi Rusak Berat dan otomatis masuk status Maintenance.`
        : `Aset ${transaksiDipilih.value.namaAset} (${transaksiDipilih.value.kodeAset}) telah ditandai Dikembalikan dan kini berstatus Tersedia.`
    transaksiDipilih.value = null
  }
}
</script>

<style scoped>
.aset-item-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.aset-thumb-box {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  background-color: #eff6ff;
  flex-shrink: 0;
}

.aksi-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.action-return {
  background-color: #dcfce7;
  color: #15803d;
  border: 1px solid #bbf7d0;
  border-radius: 6px;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 4px 10px;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.action-return:hover {
  background-color: #bbf7d0;
}

.ringkasan-pinjam-box {
  padding: 12px 14px;
  margin-bottom: 16px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.84rem;
  color: #334155;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.riwayat-note-group {
  display: grid;
  grid-template-columns: 1fr;
  gap: 6px;
  margin-top: 6px;
}

.riwayat-note-group--2col {
  grid-template-columns: repeat(2, minmax(150px, 1fr));
  min-width: 310px;
}

.riwayat-note {
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 0.74rem;
  line-height: 1.4;
}

.riwayat-note--pinjam {
  background-color: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
}

.riwayat-note--kembali {
  background-color: #f0fdf4;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.riwayat-note--danger {
  background-color: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.filter-select-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-reset-hp {
  display: none;
}

@media (max-width: 640px) {
  .btn-reset-hp {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 7px 10px;
    font-size: 0.78rem;
    font-weight: 600;
    color: #334155;
    background-color: #f1f5f9;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    cursor: pointer;
    flex-shrink: 0;
  }

  .btn-reset-hp:hover {
    background-color: #e2e8f0;
    color: #0f172a;
  }
}
</style>