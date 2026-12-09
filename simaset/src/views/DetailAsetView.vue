<template>
  <div class="page-section">
    <!-- Tombol Kembali ke Daftar Aset -->
    <div>
      <button type="button" class="back-link" @click="kembaliKeDaftarAset">
        &larr; Kembali ke Daftar Aset
      </button>
    </div>

    <!-- State Jika ID Aset Tidak Ditemukan di Store -->
    <DsCard v-if="!aset" variant="outlined" class="loading-state">
      <p class="font-semibold" style="color:#0f172a; margin-bottom:6px;">
        Data aset tidak ditemukan
      </p>
      <p style="margin-bottom:16px;">
        Aset dengan kode "{{ route.params.id }}" tidak tersedia atau sudah dihapus.
      </p>
      <DsButton variant="primary" size="medium" @click="kembaliKeDaftarAset">
        Kembali ke Daftar Aset
      </DsButton>
    </DsCard>

    <!-- Konten Utama Detail Aset -->
    <template v-else>
      <!-- Kartu Header Aset -->
      <DsCard variant="outlined" class="detail-header-card">
        <div class="detail-header-left">
          <div class="detail-thumb"></div>
          <div>
            <div class="detail-title-row">
              <h2 class="detail-aset-name">{{ aset.nama }}</h2>
              <span :class="['status-pill', warnaStatus(aset.status)]">
                • {{ labelStatus(aset.status) }}
              </span>
            </div>
            <p class="detail-aset-meta">
              {{ aset.id }} &bull; {{ aset.kategori }}
            </p>
          </div>
        </div>

        <div class="detail-header-actions">
          <DsButton
            v-if="bisaKelolaAset"
            variant="secondary"
            size="medium"
            @click="router.push({ path: `/aset/${aset.id}/edit`, query: route.query })"
          >
            Edit Aset
          </DsButton>

          <!-- Tombol Kembalikan Aset (Muncul khusus jika aset sedang Dipinjam & user Admin/Superadmin) -->
          <DsButton
            v-if="bisaKelolaAset && aset.status === 'Dipinjam' && transaksiAktif"
            variant="success"
            size="medium"
            @click="bukaModalKembali"
          >
            Kembalikan Aset
          </DsButton>

          <!-- Tombol Pinjamkan Aset (Wajib nonaktif jika status bukan Tersedia) -->
          <DsButton
            v-if="bisaKelolaAset"
            variant="primary"
            size="medium"
            :disabled="aset.status !== 'Tersedia'"
            @click="bukaModalPinjam"
          >
            Pinjamkan Aset
          </DsButton>
        </div>
      </DsCard>

      <!-- Notifikasi Sukses Peminjaman / Pengembalian -->
      <div
        v-if="pesanSukses"
        class="status-pill status-pill--green"
        style="border-radius:8px; padding:10px 14px;"
      >
        {{ pesanSukses }}
      </div>

      <!-- Grid 2 Kolom: Informasi & Spesifikasi (Kiri) + Riwayat Peminjaman Nyata (Kanan) -->
      <div class="detail-bottom-grid">
        <!-- Kolom Kiri: Informasi & Spesifikasi -->
        <DsCard variant="outlined" class="detail-panel">
          <h3 class="detail-panel-title">Informasi &amp; Spesifikasi</h3>

          <div class="spec-list">
            <div class="spec-row">
              <span class="spec-label">Kode Aset</span>
              <span class="spec-value">{{ aset.id }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Nomor Seri</span>
              <span class="spec-value">{{ aset.nomorSeri || '-' }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Kategori</span>
              <span class="spec-value">{{ aset.kategori }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Lokasi Penyimpanan</span>
              <span class="spec-value">{{ aset.lokasi }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Tanggal Pembelian</span>
              <span class="spec-value">{{ formatTanggal(aset.tanggalBeli) }}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Kondisi Fisik</span>
              <span class="spec-value">{{ aset.kondisi || 'Baik' }}</span>
            </div>
          </div>

          <div class="catatan-box">
            <div class="catatan-title">Catatan Spesifik :</div>
            <p class="catatan-text">
              {{ aset.keterangan || 'Belum ada catatan spesifikasi tambahan untuk aset ini.' }}
            </p>
          </div>
        </DsCard>

        <!-- Kolom Kanan: Riwayat Peminjaman & Maintenance Aset Ini -->
        <DsCard variant="outlined" class="detail-panel" style="padding:0; overflow:hidden;">
          <div style="padding:20px 20px 14px 20px;">
            <h3 class="detail-panel-title" style="margin:0;">Riwayat Peminjaman Aset Ini</h3>
          </div>

          <div v-if="riwayatAsetIni.length === 0" class="loading-state" style="padding:28px 20px;">
            <p style="margin:0; font-size:0.84rem;">
              Belum ada riwayat peminjaman untuk aset ini.
            </p>
          </div>

          <div v-else class="table-responsive">
            <table class="data-table detail-history-table">
              <thead>
                <tr>
                  <th>PEMINJAM &amp; CATATAN</th>
                  <th>TGL PINJAM</th>
                  <th>TGL KEMBALI</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="riwayat in riwayatAsetIni" :key="riwayat.id">
                  <td class="riwayat-note-cell">
                    <div class="font-semibold" style="color:#0f172a;">{{ riwayat.namaPeminjam }}</div>
                    <div style="font-size:0.74rem; color:#94a3b8;">{{ riwayat.divisi }}</div>
                    <div
                      v-if="riwayat.keperluan || (riwayat.status === 'Dikembalikan' && ambilCatatanKembali(riwayat))"
                      :class="[
                        'riwayat-note-group',
                        riwayat.keperluan && riwayat.status === 'Dikembalikan' && ambilCatatanKembali(riwayat)
                          ? 'riwayat-note-group--2col'
                          : ''
                      ]"
                    >
                      <div
                        v-if="riwayat.keperluan"
                        :class="[
                          'riwayat-note',
                          isLogMaintenance(riwayat) ? 'riwayat-note--danger' : 'riwayat-note--pinjam'
                        ]"
                      >
                        <strong>{{ isLogMaintenance(riwayat) ? 'Maintenance:' : 'Keperluan:' }}</strong>
                        {{ riwayat.keperluan }}
                      </div>
                      <div
                        v-if="riwayat.status === 'Dikembalikan' && ambilCatatanKembali(riwayat)"
                        :class="[
                          'riwayat-note',
                          tipeCatatanKembali(riwayat) === 'danger'
                            ? 'riwayat-note--danger'
                            : tipeCatatanKembali(riwayat) === 'warning'
                              ? 'riwayat-note--warning'
                              : 'riwayat-note--kembali'
                        ]"
                      >
                        <strong>Catatan Kembali:</strong> {{ ambilCatatanKembali(riwayat) }}
                        <span
                          v-if="tipeCatatanKembali(riwayat) === 'warning'"
                          class="perlu-perbaikan-tag"
                        >
                          • perlu perbaikan
                        </span>
                      </div>
                    </div>
                  </td>
                  <td class="text-nowrap" style="color:#64748b;">
                    {{ formatTanggal(riwayat.tglPinjam) }}
                  </td>
                  <td class="text-nowrap" style="color:#64748b;">
                    {{ riwayat.tglKembali ? formatTanggal(riwayat.tglKembali) : '-' }}
                  </td>
                  <td class="text-nowrap">
                    <span
                      :class="[
                        'status-pill',
                        riwayat.status === 'Maintenance'
                          ? 'status-pill--red'
                          : warnaStatus(riwayat.status)
                      ]"
                    >
                      • {{ labelRiwayatStatus(riwayat.status) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </DsCard>
      </div>
    </template>

    <!-- MODAL 1: Catat Peminjaman Aset -->
    <DsModal
      v-model="modalPinjamTerbuka"
      title="Catat Peminjaman Aset"
      subtitle="Isi data karyawan peminjam dan tanggal peminjaman aset"
    >
      <form class="form-stack" @submit.prevent="simpanPeminjaman">
        <div v-if="errorModal" class="alert-error">{{ errorModal }}</div>

        <DsInput
          :modelValue="aset ? `${aset.id} - ${aset.nama}` : ''"
          label="Aset yang Dipinjam"
          placeholder=""
          readonly
        />

        <div class="form-row-2">
          <div>
            <DsInput
              v-model="formPinjam.namaPeminjam"
              label="Nama Peminjam"
              list="list-karyawan-detail"
              placeholder="Ketik nama / pilih karyawan . . ."
            />
            <datalist id="list-karyawan-detail">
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

        <div class="form-row-2 tanggal-pinjam-row">
          <DsInput
            v-model="formPinjam.tglPinjam"
            label="Tanggal Pinjam"
            type="date"
          />
          <div class="estimasi-kembali-wrap">
            <DsInput
              v-model="formPinjam.estimasiKembali"
              label="Estimasi Kembali"
              type="date"
              :min="formPinjam.tglPinjam || undefined"
            />
            <button
              type="button"
              class="kalender-mini-btn"
              @click="toggleKalenderEstimasi"
            >
              {{ kalenderTerbuka ? 'Tutup Kalender' : 'Pilih via Kalender' }}
            </button>
          </div>
        </div>

        <!-- Kalender ringkas di dalam modal agar aman di layar HP tanpa keluar frame -->
        <div v-if="kalenderTerbuka" class="mini-kalender-box">
          <div class="mini-kalender-head">
            <button type="button" class="mini-kalender-nav" @click="geserBulan(-1)">&lsaquo;</button>
            <span class="mini-kalender-title">{{ labelBulanKalender }}</span>
            <button type="button" class="mini-kalender-nav" @click="geserBulan(1)">&rsaquo;</button>
          </div>
          <div class="mini-kalender-hari">
            <span v-for="h in ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']" :key="h">{{ h }}</span>
          </div>
          <div class="mini-kalender-grid">
            <span
              v-for="(sel, idx) in daftarHariKalender"
              :key="idx"
              :class="[
                'mini-kalender-tgl',
                !sel.iso ? 'mini-kalender-tgl--kosong' : '',
                sel.terlarang ? 'mini-kalender-tgl--disabled' : '',
                formPinjam.estimasiKembali === sel.iso ? 'mini-kalender-tgl--aktif' : ''
              ]"
              :disabled="!sel.iso || sel.terlarang"
              @click="pilihTanggalKalender(sel)"
            >
              {{ sel.hari || '' }}
            </span>
          </div>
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
      <form v-if="transaksiAktif" class="form-stack" @submit.prevent="simpanPengembalian">
        <div class="ringkasan-pinjam-box">
          <div><strong>Aset:</strong> {{ aset.nama }} ({{ aset.id }})</div>
          <div><strong>Peminjam:</strong> {{ transaksiAktif.namaPeminjam }} ({{ transaksiAktif.divisi }})</div>
          <div><strong>Tanggal Pinjam:</strong> {{ formatTanggal(transaksiAktif.tglPinjam) }}</div>
          <div v-if="transaksiAktif.keperluan">
            <strong>Keperluan Pinjam:</strong> {{ transaksiAktif.keperluan }}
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
import { useRoute, useRouter } from 'vue-router'
import { useAsetStore } from '../stores/asetStore'
import { usePeminjamanStore } from '../stores/peminjamanStore'
import { useKaryawan } from '../composables/useKaryawan'
import { useFormat } from '../composables/useFormat'
import DsCard from '../components/Ds/DsCard.vue'
import DsButton from '../components/Ds/DsButton.vue'
import DsModal from '../components/Ds/DsModal.vue'
import DsInput from '../components/Ds/DsInput.vue'
import DsSelect from '../components/Ds/DsSelect.vue'

// 1. Inisialisasi route, router, Pinia store, & composables
const route = useRoute()
const router = useRouter()
const asetStore = useAsetStore()
const peminjamanStore = usePeminjamanStore()
const { daftarKaryawan, muatKaryawan } = useKaryawan()
const { formatTanggal, warnaStatus, labelStatus } = useFormat()

function kembaliKeDaftarAset() {
  const query = {}
  if (typeof route.query.page === 'string' && route.query.page) {
    query.page = route.query.page
  }
  if (typeof route.query.q === 'string' && route.query.q) {
    query.q = route.query.q
  }
  if (typeof route.query.status === 'string' && route.query.status) {
    query.status = route.query.status
  }

  router.push({
    path: '/aset',
    query
  })
}

const pesanSukses = ref('')
const errorModal = ref('')
const modalPinjamTerbuka = ref(false)
const modalKembaliTerbuka = ref(false)
const kalenderTerbuka = ref(false)

const patokanBulan = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))

const namaBulan = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
]

const labelBulanKalender = computed(() => {
  const thn = patokanBulan.value.getFullYear()
  const bln = patokanBulan.value.getMonth()
  return `${namaBulan[bln]} ${thn}`
})

const daftarHariKalender = computed(() => {
  const thn = patokanBulan.value.getFullYear()
  const bln = patokanBulan.value.getMonth()
  const hariPertama = new Date(thn, bln, 1).getDay()
  const jumlahHari = new Date(thn, bln + 1, 0).getDate()
  const batasMin = formPinjam.tglPinjam || ''
  const hasil = []

  for (let i = 0; i < hariPertama; i++) {
    hasil.push({ hari: '', iso: '', terlarang: true })
  }

  for (let d = 1; d <= jumlahHari; d++) {
    const mm = String(bln + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    const iso = `${thn}-${mm}-${dd}`
    hasil.push({
      hari: d,
      iso,
      terlarang: Boolean(batasMin && iso < batasMin)
    })
  }

  return hasil
})

function toggleKalenderEstimasi() {
  const sumber = formPinjam.estimasiKembali || formPinjam.tglPinjam
  if (sumber) {
    const [y, m] = sumber.split('-').map(Number)
    if (y && m) {
      patokanBulan.value = new Date(y, m - 1, 1)
    }
  }
  kalenderTerbuka.value = !kalenderTerbuka.value
}

function geserBulan(delta) {
  patokanBulan.value = new Date(
    patokanBulan.value.getFullYear(),
    patokanBulan.value.getMonth() + delta,
    1
  )
}

function pilihTanggalKalender(sel) {
  if (!sel?.iso || sel.terlarang) return
  formPinjam.estimasiKembali = sel.iso
  kalenderTerbuka.value = false
}

// Helper membaca catatan & deteksi kondisi pengembalian / maintenance
function ambilCatatanKembali(item) {
  if (!item) return ''
  return (item.catatanPengembalian || item.catatanKembali || item.catatan || '').trim()
}

function isLogMaintenance(item) {
  return Boolean(item?.isMaintenance || item?.status === 'Maintenance' || item?.kodePeminjam === 'MAINTENANCE')
}

function tipeCatatanKembali(item) {
  const kondisi = String(item?.kondisiKembali || '').toLowerCase()
  const catatan = ambilCatatanKembali(item).toLowerCase()

  if (kondisi === 'rusak berat' || /rusak berat|pecah|hancur|total/i.test(catatan)) {
    return 'danger'
  }
  if (kondisi === 'rusak ringan' || /rusak ringan|retak|lecet|perlu perbaikan/i.test(catatan)) {
    return 'warning'
  }
  return 'kembali'
}

function labelRiwayatStatus(status) {
  if (status === 'Dikembalikan') return 'Selesai'
  if (status === 'Maintenance') return 'Maintenance'
  return 'Dipinjam'
}

// 2. Muat data aset, transaksi peminjaman, dan karyawan saat halaman dibuka
onMounted(() => {
  asetStore.muatAset()
  peminjamanStore.muatPeminjaman()
  muatKaryawan()
})

// 3. Ambil data aset aktif, riwayat aset ini, & transaksi aktif (jika sedang dipinjam)
const aset = computed(() => asetStore.ambilAsetById(route.params.id))
const riwayatAsetIni = computed(() =>
  aset.value ? peminjamanStore.riwayatPerAset(aset.value.id) : []
)
const transaksiAktif = computed(() =>
  aset.value ? peminjamanStore.peminjamanAktifByAset(aset.value.id) : null
)

// 4. Cek role user login (Admin & Superadmin bisa kelola peminjaman & pengembalian)
const bisaKelolaAset = computed(() => {
  const raw = sessionStorage.getItem('simaset_user')
  const user = raw ? JSON.parse(raw) : null
  return user && ['superadmin', 'admin'].includes(user.role)
})

const opsiKondisi = [
  { value: 'Sangat Baik', label: 'Sangat Baik' },
  { value: 'Baik', label: 'Baik' },
  { value: 'Rusak Ringan', label: 'Rusak Ringan' },
  { value: 'Rusak Berat', label: 'Rusak Berat' }
]

// 5. State Form Modal Peminjaman & Pengembalian (mendukung pilih saran karyawan maupun ketik manual)
const formPinjam = reactive({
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

// 6. Buka Modal Peminjaman dengan state bersih
function bukaModalPinjam() {
  if (!aset.value || aset.value.status !== 'Tersedia') return
  errorModal.value = ''
  pesanSukses.value = ''
  kalenderTerbuka.value = false
  const hariIni = new Date().toISOString().slice(0, 10)
  Object.assign(formPinjam, {
    namaPeminjam: '',
    kodeKaryawan: '',
    divisi: '',
    tglPinjam: hariIni,
    estimasiKembali: '',
    keperluan: ''
  })
  modalPinjamTerbuka.value = true
}

// 7. Simpan Peminjaman Baru ke Pinia Store
function simpanPeminjaman() {
  errorModal.value = ''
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
    kodeAset: aset.value.id,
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

  kalenderTerbuka.value = false
  modalPinjamTerbuka.value = false
  pesanSukses.value = `Berhasil mencatat peminjaman ${aset.value.nama} kepada ${namaFinal}.`
}

// 8. Buka Modal Konfirmasi Pengembalian
function bukaModalKembali() {
  if (!transaksiAktif.value) return
  pesanSukses.value = ''
  formKembali.kondisi = aset.value.kondisi || 'Baik'
  formKembali.catatan = ''
  modalKembaliTerbuka.value = true
}

// 9. Proses Tandai Dikembalikan
function simpanPengembalian() {
  if (!transaksiAktif.value) return
  const catatanBersih = formKembali.catatan.trim()
  const hasil = peminjamanStore.kembalikanAset(
    transaksiAktif.value.id,
    catatanBersih,
    formKembali.kondisi
  )
  if (hasil.sukses) {
    if (catatanBersih && !ambilCatatanKembali(transaksiAktif.value)) {
      transaksiAktif.value.catatanPengembalian = catatanBersih
    }

    // Jika dikembalikan Rusak Berat, otomatis buat log Maintenance merah juga
    if (hasil.statusAset === 'Perbaikan') {
      const hariIni = new Date().toISOString().slice(0, 10)
      peminjamanStore.daftarPeminjaman.unshift({
        id: `MNT-${Date.now()}`,
        kodeAset: aset.value.id,
        namaAset: aset.value.nama,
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
        ? `Aset ${aset.value.nama} (${aset.value.id}) dikembalikan dengan kondisi Rusak Berat dan otomatis masuk status Maintenance.`
        : `Aset ${aset.value.nama} (${aset.value.id}) telah ditandai Dikembalikan dan kini berstatus Tersedia.`
  }
}
</script>

<style scoped>
.back-link {
  background: none;
  border: none;
  color: #64748b;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}

.back-link:hover {
  color: #0f172a;
}

.detail-header-card {
  padding: 20px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.detail-header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.detail-thumb {
  width: 56px;
  height: 56px;
  border-radius: 10px;
  background-color: #eff6ff;
  flex-shrink: 0;
}

.detail-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.detail-aset-name {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}

.detail-aset-meta {
  margin: 4px 0 0 0;
  font-size: 0.85rem;
  color: #64748b;
}

.detail-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.detail-bottom-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.45fr);
  gap: 20px;
  align-items: start;
}

.detail-panel {
  padding: 20px 24px;
  min-width: 0;
}

.detail-panel-title {
  margin: 0 0 14px 0;
  font-size: 0.98rem;
  font-weight: 700;
  color: #0f172a;
}

.detail-history-table th,
.detail-history-table td {
  padding: 12px 12px;
  font-size: 0.82rem;
  vertical-align: top;
}

.riwayat-note-cell {
  min-width: 240px;
  width: 100%;
}

.riwayat-note-group {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  margin-top: 8px;
  width: 100%;
}

.riwayat-note-group--2col {
  grid-template-columns: repeat(2, minmax(150px, 1fr));
  min-width: 320px;
  align-items: stretch;
}

.riwayat-note {
  padding: 6px 9px;
  border-radius: 6px;
  font-size: 0.73rem;
  line-height: 1.38;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  overflow-wrap: anywhere;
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

.riwayat-note--warning {
  background-color: #fff7ed;
  color: #c2410c;
  border: 1px solid #fed7aa;
}

.riwayat-note--danger {
  background-color: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.perlu-perbaikan-tag {
  display: inline-block;
  margin-left: 4px;
  font-size: 0.68rem;
  font-weight: 600;
  color: #ea580c;
}

.estimasi-kembali-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.kalender-mini-btn {
  align-self: flex-start;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #334155;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 6px;
  cursor: pointer;
}

.kalender-mini-btn:hover {
  background: #e2e8f0;
}

.mini-kalender-box {
  border: 1px solid #e2e8f0;
  background-color: #f8fafc;
  border-radius: 10px;
  padding: 10px;
  max-width: 100%;
  box-sizing: border-box;
}

.mini-kalender-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 0.82rem;
  font-weight: 700;
  color: #0f172a;
}

.mini-kalender-nav {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 2px 8px;
  cursor: pointer;
  font-size: 0.85rem;
  color: #334155;
}

.mini-kalender-hari {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  text-align: center;
  font-size: 0.68rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 4px;
}

.mini-kalender-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 3px;
}

.mini-kalender-tgl {
  border: 1px solid transparent;
  background: #ffffff;
  color: #0f172a;
  font-size: 0.74rem;
  padding: 5px 0;
  border-radius: 6px;
  text-align: center;
  cursor: pointer;
}

.mini-kalender-tgl:hover:not(:disabled) {
  border-color: #2563eb;
  color: #2563eb;
}

.mini-kalender-tgl--aktif {
  background: #2563eb !important;
  color: #ffffff !important;
  font-weight: 700;
}

.mini-kalender-tgl--disabled {
  color: #cbd5e1;
  background: #f1f5f9;
  cursor: not-allowed;
}

.mini-kalender-tgl--kosong {
  background: transparent;
  pointer-events: none;
}

.spec-list {
  display: flex;
  flex-direction: column;
}

.spec-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #f1f5f9;
  font-size: 0.86rem;
}

.spec-label {
  color: #64748b;
}

.spec-value {
  font-weight: 600;
  color: #0f172a;
  text-align: right;
}

.catatan-box {
  margin-top: 16px;
  padding: 14px 16px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.catatan-title {
  font-size: 0.8rem;
  font-weight: 700;
  color: #334155;
  margin-bottom: 4px;
}

.catatan-text {
  margin: 0;
  font-size: 0.82rem;
  color: #64748b;
  line-height: 1.5;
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

@media (max-width: 960px) {
  .detail-bottom-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 600px) {
  .riwayat-note-cell {
    min-width: 240px;
  }

  .riwayat-note-group--2col {
    grid-template-columns: repeat(2, minmax(135px, 1fr));
    min-width: 280px;
  }

  .tanggal-pinjam-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
}
</style>