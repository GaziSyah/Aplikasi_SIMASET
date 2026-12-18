<template>
  <div class="modul-pinjam-wrap">
    <!-- Header Modul Peminjaman -->
    <div class="modul-header">
      <div>
        <div class="modul-badge-row">
          <span class="modul-tag">Modul Peminjaman Terpadu</span>
        </div>
        <h2 class="modul-title">Pusat Layanan Peminjaman Aset</h2>
        <p class="modul-subtitle">
          Kelola transaksi pinjam, pantau tenggat pengembalian, dan cek kuota karyawan dalam satu layar
        </p>
      </div>

      <div class="modul-header-actions">
        <DsButton variant="secondary" size="medium" @click="router.push('/riwayat')">
          Riwayat Lengkap ({{ peminjamanStore.daftarPeminjaman.length }})
        </DsButton>
        <DsButton variant="primary" size="medium" @click="bukaModalPinjam()">
          + Catat Peminjaman
        </DsButton>
      </div>
    </div>

    <!-- Notifikasi Sukses Transaksi -->
    <div
      v-if="pesanSukses"
      class="status-pill status-pill--green"
      style="border-radius:8px; padding:10px 14px;"
    >
      {{ pesanSukses }}
    </div>

    <!-- Banner Peringatan Jika Ada Peminjaman Melewati Estimasi Kembali (Klik Langsung ke Detail Aset) -->
    <div v-if="daftarTerlambat.length > 0" class="overdue-banner">
      <div class="overdue-banner-left">
        <div class="overdue-icon">!</div>
        <div>
          <div class="overdue-title">
            Perhatian: {{ daftarTerlambat.length }} Peminjaman Melewati Estimasi Kembali
          </div>
          <div class="overdue-chip-list">
            <button
              v-for="item in daftarTerlambat"
              :key="item.id"
              type="button"
              class="overdue-chip-btn"
              :title="`Buka detail aset ${item.namaAset}`"
              @click="router.push(`/aset/${item.kodeAset}`)"
            >
              {{ item.namaAset }} ({{ item.namaPeminjam }}) -&gt;
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 4 Kartu Statistik Khusus Operasional Peminjaman -->
    <div class="modul-stats-grid">
      <DsStatCard
        label="Sedang Dipinjam"
        :value="daftarSedangDipinjam.length"
        desc="Aset aktif di tangan karyawan"
        variant="yellow"
      />
      <DsStatCard
        label="Aset Siap Dipinjam"
        :value="daftarAsetTersedia.length"
        desc="Unit berstatus Tersedia"
        variant="green"
      />
      <DsStatCard
        label="Melewati Estimasi"
        :value="daftarTerlambat.length"
        desc="Perlu tindak lanjut kembali"
        variant="red"
      />
      <DsStatCard
        label="Selesai Dikembalikan"
        :value="peminjamanStore.jumlahDikembalikan"
        desc="Total transaksi selesai"
        variant="blue"
      />
    </div>

    <!-- Grid Utama 2 Kolom: Sedang Dipinjam (Kiri) + Aset Siap Dipinjam (Kanan) -->
    <div class="modul-main-grid">
      <!-- Kolom Kiri: Daftar Peminjaman Aktif + Tombol Cepat Kembalikan -->
      <DsCard variant="outlined" class="modul-panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">Sedang Dipinjam Karyawan ({{ daftarSedangDipinjam.length }})</h3>
            <p class="panel-sub">Klik Kembalikan saat aset diserahkan kembali oleh peminjam</p>
          </div>
          <div class="panel-search">
            <DsInput
              v-model="cariAktif"
              placeholder="Cari peminjam / aset . . ."
            />
          </div>
        </div>

        <div v-if="sedangDipinjamTersaring.length === 0" class="loading-state" style="padding:28px 20px;">
          <p class="font-semibold" style="color:#0f172a; margin-bottom:4px;">
            {{
              daftarSedangDipinjam.length === 0
                ? 'Tidak ada aset yang sedang dipinjam'
                : 'Data peminjaman aktif tidak ditemukan'
            }}
          </p>
          <p style="margin:0; font-size:0.82rem;">
            {{
              daftarSedangDipinjam.length === 0
                ? 'Semua unit aset saat ini berada di kantor atau ruang penyimpanan.'
                : `Tidak ada hasil yang cocok dengan "${cariAktif}".`
            }}
          </p>
        </div>

        <div v-else class="table-responsive">
          <table class="data-table modul-table">
            <thead>
              <tr>
                <th>ASET</th>
                <th>PEMINJAM</th>
                <th>TENGGAT</th>
                <th>AKSI</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in sedangDipinjamTersaring" :key="item.id">
                <td class="col-aset-info">
                  <div class="font-semibold" style="color:#0f172a;">{{ item.namaAset }}</div>
                  <div style="font-size:0.73rem; color:#94a3b8;">
                    {{ item.kodeAset }} &bull; {{ formatTanggal(item.tglPinjam) }}
                  </div>
                </td>
                <td class="col-peminjam-info">
                  <button
                    v-if="cariKodeKaryawan(item)"
                    type="button"
                    class="peminjam-link"
                    @click="bukaProfilKaryawan(item)"
                  >
                    {{ item.namaPeminjam }}
                  </button>
                  <div v-else class="font-semibold" style="color:#0f172a;">
                    {{ item.namaPeminjam }}
                  </div>
                  <div style="font-size:0.73rem; color:#94a3b8;">{{ item.divisi }}</div>
                </td>
                <td class="text-nowrap">
                  <span
                    :class="[
                      'status-pill',
                      isTerlambat(item) ? 'status-pill--red' : 'status-pill--yellow'
                    ]"
                  >
                    • {{
                      item.estimasiKembali && item.estimasiKembali !== '-'
                        ? formatTanggal(item.estimasiKembali)
                        : 'Tanpa Batas'
                    }}
                  </span>
                </td>
                <td class="text-nowrap">
                  <div class="aksi-inline">
                    <button
                      type="button"
                      class="btn-kembalikan-cepat"
                      @click="bukaModalKembali(item)"
                    >
                      Kembalikan
                    </button>
                    <button
                      type="button"
                      class="action-link"
                      @click="router.push(`/aset/${item.kodeAset}`)"
                    >
                      Detail
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </DsCard>

      <!-- Kolom Kanan: Daftar Aset Tersedia Siap Dipinjamkan -->
      <DsCard variant="outlined" class="modul-panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">Aset Siap Dipinjam ({{ daftarAsetTersedia.length }})</h3>
            <p class="panel-sub">Pilih unit yang tersedia untuk langsung dipinjamkan</p>
          </div>
        </div>

        <div class="panel-sub-search">
          <DsInput
            v-model="cariAsetSiap"
            placeholder="Filter nama / kode / lokasi aset . . ."
          />
        </div>

        <div v-if="asetTersediaListTersaring.length === 0" class="loading-state" style="padding:24px 18px;">
          <p style="margin:0; font-size:0.83rem;">
            {{
              daftarAsetTersedia.length === 0
                ? 'Semua aset sedang dipinjam atau dalam perbaikan.'
                : `Tidak ada aset tersedia yang cocok dengan "${cariAsetSiap}".`
            }}
          </p>
        </div>

        <div v-else class="ready-aset-list">
          <div
            v-for="asetItem in asetTersediaListTersaring"
            :key="asetItem.id"
            class="ready-aset-row"
          >
            <div class="ready-aset-info">
              <div class="ready-aset-name">{{ asetItem.nama }}</div>
              <div class="ready-aset-meta">
                {{ asetItem.id }} &bull; {{ asetItem.kategori }} &bull; {{ asetItem.lokasi }}
              </div>
            </div>
            <button
              type="button"
              class="btn-pinjam-cepat"
              @click="bukaModalPinjam(asetItem)"
            >
              Pinjamkan
            </button>
          </div>
        </div>
      </DsCard>
    </div>

    <!-- MODAL 1: Catat Peminjaman Aset -->
    <DsModal
      v-model="modalPinjamTerbuka"
      title="Catat Peminjaman Aset"
      subtitle="Pilih aset tersedia dan karyawan terdaftar (maksimal 2 aset aktif per karyawan)"
    >
      <form class="form-stack" @submit.prevent="simpanPeminjaman">
        <div v-if="errorModal" class="alert-error">{{ errorModal }}</div>

        <!-- Pilih Aset menggunakan DsCombobox -->
        <DsCombobox
          v-model="formPinjam.inputAset"
          label="Pilih Aset"
          placeholder="Ketik nama / kode aset yang tersedia . . ."
          aria-label="Tampilkan daftar aset tersedia"
          :items="asetTersediaModalTersaring"
          item-key="id"
          :item-active="(a) => formPinjam.kodeAset === a.id"
          @select="pilihAset"
        >
          <template #item="{ item: a, active }">
            <div class="combo-item-main">
              <span class="combo-item-title">{{ a.id }} - {{ a.nama }}</span>
              <span class="combo-item-sub">{{ a.kategori }} • {{ a.lokasi }}</span>
            </div>
            <span v-if="active" class="combo-check">✓</span>
          </template>
          <template #empty>
            Tidak ada aset tersedia yang cocok dengan "{{ formPinjam.inputAset.trim() }}".
          </template>
        </DsCombobox>

        <div class="form-row-2">
          <!-- Nama Peminjam menggunakan DsCombobox (Strict Autocomplete + Badge Kuota) -->
          <DsCombobox
            v-model="formPinjam.namaPeminjam"
            label="Nama Peminjam"
            placeholder="Ketik nama / kode karyawan . . ."
            aria-label="Tampilkan daftar karyawan"
            :items="karyawanSaranTersaring"
            item-key="kode"
            :item-active="(k) => formPinjam.kodeKaryawan === k.kode"
            :empty-danger="true"
            @select="pilihKaryawan"
          >
            <template #item="{ item: k, active }">
              <div class="combo-item-main">
                <span class="combo-item-title">{{ k.nama }} ({{ k.kode }})</span>
                <span class="combo-item-sub">{{ k.divisi }}</span>
              </div>
              <div class="combo-item-right">
                <span
                  :class="[
                    'quota-mini-pill',
                    infoKuotaKaryawan(k).penuh
                      ? 'quota-mini-pill--full'
                      : infoKuotaKaryawan(k).jumlahAktif > 0
                        ? 'quota-mini-pill--warn'
                        : 'quota-mini-pill--ok'
                  ]"
                >
                  {{
                    infoKuotaKaryawan(k).penuh
                      ? `Penuh ${infoKuotaKaryawan(k).jumlahAktif}/${infoKuotaKaryawan(k).batas}`
                      : `${infoKuotaKaryawan(k).jumlahAktif}/${infoKuotaKaryawan(k).batas} aktif`
                  }}
                </span>
                <span v-if="active" class="combo-check">✓</span>
              </div>
            </template>
            <template #empty>
              <span v-if="formPinjam.divisi.trim() && !karyawanTerpilih">
                Tidak ada karyawan di divisi <strong>"{{ formPinjam.divisi.trim() }}"</strong>
                <span v-if="formPinjam.namaPeminjam.trim()">
                  yang cocok dengan <strong>"{{ formPinjam.namaPeminjam.trim() }}"</strong>
                </span>.
              </span>
              <span v-else>
                Karyawan <strong>"{{ formPinjam.namaPeminjam.trim() }}"</strong> tidak terdaftar di data karyawan.
              </span>
            </template>
          </DsCombobox>

          <!-- Divisi / Departemen menggunakan DsCombobox (Filter Dua Arah dengan Nama Peminjam) -->
          <DsCombobox
            v-model="formPinjam.divisi"
            label="Divisi / Departemen"
            placeholder="Pilih / ketik divisi . . ."
            aria-label="Tampilkan daftar divisi"
            :items="divisiSaranTersaring"
            :empty-danger="true"
            @input="onInputDivisi"
            @select="pilihDivisi"
          >
            <template #empty>
              Divisi <strong>"{{ formPinjam.divisi.trim() }}"</strong> tidak ditemukan.
            </template>
          </DsCombobox>
        </div>

        <!-- Peringatan Jika Nama Diketik Belum Terpilih dari Daftar Karyawan -->
        <div
          v-if="formPinjam.namaPeminjam.trim() && !karyawanTerpilih"
          class="quota-banner quota-banner--danger"
        >
          <div class="quota-banner-warn">
            Pilih karyawan dari daftar saran agar kuota peminjaman dan riwayat profil tercatat akurat.
          </div>
        </div>

        <!-- Indikator Kuota Peminjaman Karyawan Terpilih -->
        <div
          v-else-if="kuotaPeminjamTerpilih"
          :class="[
            'quota-banner',
            kuotaPeminjamTerpilih.penuh ? 'quota-banner--danger' : 'quota-banner--info'
          ]"
        >
          <div class="quota-banner-head">
            <span>
              Kuota Peminjaman Aktif ({{ karyawanTerpilih.nama }}):
              <strong>{{ kuotaPeminjamTerpilih.jumlahAktif }} / {{ kuotaPeminjamTerpilih.batas }} aset</strong>
            </span>
            <span class="quota-banner-badge">
              {{
                kuotaPeminjamTerpilih.penuh
                  ? 'Batas Maksimal Tercapai'
                  : `Sisa kuota: ${kuotaPeminjamTerpilih.sisa}`
              }}
            </span>
          </div>
          <div v-if="kuotaPeminjamTerpilih.daftarAktif.length > 0" class="quota-banner-list">
            Sedang dipinjam:
            <strong>
              {{
                kuotaPeminjamTerpilih.daftarAktif
                  .map((item) => `${item.namaAset} (${item.kodeAset})`)
                  .join(', ')
              }}
            </strong>
          </div>
          <div v-if="kuotaPeminjamTerpilih.penuh" class="quota-banner-warn">
            Karyawan ini harus mengembalikan minimal 1 aset terlebih dahulu sebelum meminjam aset baru.
          </div>
        </div>

        <!-- Baris Input Tanggal (Kalender Bawaan Browser) -->
        <div class="form-row-2">
          <DsInput
            v-model="formPinjam.tglPinjam"
            label="Tanggal Pinjam"
            type="date"
            disabled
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
          <DsButton
            type="submit"
            variant="primary"
            size="medium"
            :disabled="
              !karyawanTerpilih ||
              Boolean(kuotaPeminjamTerpilih && kuotaPeminjamTerpilih.penuh)
            "
          >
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
import { usePeminjamanStore, ambilTanggalHariIniLokal } from '../stores/peminjamanStore'
import { useKaryawan } from '../composables/useKaryawan'
import { useFormat } from '../composables/useFormat'
import DsButton from '../components/Ds/DsButton.vue'
import DsCard from '../components/Ds/DsCard.vue'
import DsStatCard from '../components/Ds/DsStatCard.vue'
import DsInput from '../components/Ds/DsInput.vue'
import DsSelect from '../components/Ds/DsSelect.vue'
import DsCombobox from '../components/Ds/DsCombobox.vue'
import DsModal from '../components/Ds/DsModal.vue'

// 1. Inisialisasi router, store, & composables
const router = useRouter()
const asetStore = useAsetStore()
const peminjamanStore = usePeminjamanStore()
const { daftarKaryawan, muatKaryawan } = useKaryawan()
const { formatTanggal } = useFormat()

onMounted(() => {
  asetStore.muatAset()
  peminjamanStore.muatPeminjaman()
  muatKaryawan()
})

// 2. Data peminjaman aktif & pengecekan keterlambatan berdasarkan tanggal lokal WIB
const daftarSedangDipinjam = computed(() =>
  peminjamanStore.daftarPeminjaman.filter((item) => item.status === 'Dipinjamkan')
)

// Mengecek apakah satu transaksi peminjaman sudah melewati batas estimasi kembali
function isTerlambat(item) {
  if (!item?.estimasiKembali || item.estimasiKembali === '-') return false
  return item.estimasiKembali < ambilTanggalHariIniLokal()
}

const daftarTerlambat = computed(() =>
  daftarSedangDipinjam.value.filter((item) => isTerlambat(item))
)

// 3. Pencarian di tabel peminjaman aktif & daftar aset siap dipinjam
const cariAktif = ref('')
const cariAsetSiap = ref('')

const sedangDipinjamTersaring = computed(() => {
  const q = cariAktif.value.trim().toLowerCase()
  if (!q) return daftarSedangDipinjam.value
  return daftarSedangDipinjam.value.filter(
    (item) =>
      item.namaPeminjam.toLowerCase().includes(q) ||
      item.namaAset.toLowerCase().includes(q) ||
      item.kodeAset.toLowerCase().includes(q) ||
      String(item.divisi || '').toLowerCase().includes(q)
  )
})

const daftarAsetTersedia = computed(() =>
  asetStore.daftarAset.filter((a) => a.status === 'Tersedia')
)

const asetTersediaListTersaring = computed(() => {
  const q = cariAsetSiap.value.trim().toLowerCase()
  if (!q) return daftarAsetTersedia.value
  return daftarAsetTersedia.value.filter(
    (a) =>
      a.nama.toLowerCase().includes(q) ||
      a.id.toLowerCase().includes(q) ||
      String(a.kategori || '').toLowerCase().includes(q) ||
      String(a.lokasi || '').toLowerCase().includes(q)
  )
})

// Mencari kode karyawan dari data transaksi agar link profil peminjam bisa dibuka
function cariKodeKaryawan(item) {
  const kodeLangsung = String(item?.kodePeminjam || '').trim().toUpperCase()
  if (kodeLangsung && kodeLangsung !== '-' && kodeLangsung !== 'MANUAL') {
    const ada = daftarKaryawan.value.some(
      (k) => String(k.kode || '').trim().toUpperCase() === kodeLangsung
    )
    if (ada) return kodeLangsung
  }
  const namaTarget = String(item?.namaPeminjam || '').trim().toLowerCase()
  const cocok = daftarKaryawan.value.find(
    (k) => String(k.nama || '').trim().toLowerCase() === namaTarget
  )
  return cocok ? cocok.kode : ''
}

// Mengarahkan ke halaman detail profil karyawan peminjam
function bukaProfilKaryawan(item) {
  const kode = cariKodeKaryawan(item)
  if (!kode) return
  router.push({
    path: `/karyawan/${kode}`,
    query: { from: 'modul-pinjam' }
  })
}

// 4. State, Ref Kalender, & logika Modal Catat Peminjaman + Modal Pengembalian
const pesanSukses = ref('')
const errorModal = ref('')
const modalPinjamTerbuka = ref(false)
const modalKembaliTerbuka = ref(false)
const transaksiDipilih = ref(null)

const boxTglPinjamRef = ref(null)
const boxEstimasiKembaliRef = ref(null)

// Memicu kalender bawaan browser saat tombol ikon kalender diklik
function bukaKalender(wrapperEl) {
  const inputEl = wrapperEl?.querySelector('input[type="date"]')
  if (!inputEl) return
  inputEl.focus()
  if (typeof inputEl.showPicker === 'function') {
    try {
      inputEl.showPicker()
    } catch {
      inputEl.click()
    }
  } else {
    inputEl.click()
  }
}

const opsiKondisi = [
  { value: 'Sangat Baik', label: 'Sangat Baik' },
  { value: 'Baik', label: 'Baik' },
  { value: 'Rusak Ringan', label: 'Rusak Ringan' },
  { value: 'Rusak Berat', label: 'Rusak Berat' }
]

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

const asetTersediaModalTersaring = computed(() => {
  const kata = String(formPinjam.inputAset || '').trim().toLowerCase()
  if (!kata) return daftarAsetTersedia.value
  const persisSama = daftarAsetTersedia.value.some(
    (a) => `${a.id} - ${a.nama}`.toLowerCase() === kata
  )
  if (persisSama) return daftarAsetTersedia.value
  return daftarAsetTersedia.value.filter(
    (a) =>
      `${a.id} - ${a.nama}`.toLowerCase().includes(kata) ||
      a.id.toLowerCase().includes(kata) ||
      a.nama.toLowerCase().includes(kata)
  )
})

// Mengisi kolom aset dengan unit yang dipilih dari DsCombobox
function pilihAset(asetItem) {
  formPinjam.inputAset = `${asetItem.id} - ${asetItem.nama}`
  formPinjam.kodeAset = asetItem.id
}

// Menghitung kuota peminjaman aktif milik satu karyawan
function infoKuotaKaryawan(karyawanItem) {
  return peminjamanStore.cekKuotaKaryawan(karyawanItem.kode, karyawanItem.nama)
}

// Daftar divisi unik yang otomatis diambil dari data karyawan terdaftar
const daftarDivisiUnik = computed(() => {
  const semuaDivisi = daftarKaryawan.value
    .map((k) => String(k.divisi || '').trim())
    .filter(Boolean)
  return [...new Set(semuaDivisi)]
})

// Menyaring daftar saran divisi sesuai teks yang diketik di kolom Divisi / Departemen
const divisiSaranTersaring = computed(() => {
  const kata = String(formPinjam.divisi || '').trim().toLowerCase()
  if (!kata) return daftarDivisiUnik.value
  const persisSama = daftarDivisiUnik.value.some((div) => div.toLowerCase() === kata)
  if (persisSama) return daftarDivisiUnik.value
  return daftarDivisiUnik.value.filter((div) => div.toLowerCase().includes(kata))
})

// Pencocokan strict + auto-fill dari master daftarKaryawan
function cariKaryawanDariInput(teksInput) {
  const bersih = teksInput.trim().replace(/\s+/g, ' ').toLowerCase()
  if (!bersih) return null
  return (
    daftarKaryawan.value.find(
      (k) =>
        `${k.nama} (${k.kode})`.toLowerCase() === bersih ||
        k.nama.trim().toLowerCase() === bersih ||
        k.kode.trim().toLowerCase() === bersih
    ) || null
  )
}

const karyawanTerpilih = computed(() => {
  if (formPinjam.kodeKaryawan) {
    const byKode = daftarKaryawan.value.find(
      (k) => k.kode.toLowerCase() === formPinjam.kodeKaryawan.toLowerCase()
    )
    if (byKode) return byKode
  }
  return cariKaryawanDariInput(formPinjam.namaPeminjam)
})

const kuotaPeminjamTerpilih = computed(() => {
  if (!karyawanTerpilih.value) return null
  return peminjamanStore.cekKuotaKaryawan(
    karyawanTerpilih.value.kode,
    karyawanTerpilih.value.nama
  )
})

// Menyaring daftar karyawan berdasarkan kolom Divisi yang diketik dan teks Nama Peminjam
const karyawanSaranTersaring = computed(() => {
  const kataNama = String(formPinjam.namaPeminjam || '').trim().toLowerCase()
  const kataDivisi = String(formPinjam.divisi || '').trim().toLowerCase()

  const persisSamaKaryawan = daftarKaryawan.value.some(
    (k) => `${k.nama} (${k.kode})`.toLowerCase() === kataNama || k.nama.toLowerCase() === kataNama
  )

  if (persisSamaKaryawan) return daftarKaryawan.value

  let hasil = daftarKaryawan.value
  if (kataDivisi) {
    hasil = hasil.filter((k) => String(k.divisi || '').toLowerCase().includes(kataDivisi))
  }

  if (kataNama) {
    hasil = hasil.filter(
      (k) =>
        `${k.nama} (${k.kode})`.toLowerCase().includes(kataNama) ||
        k.nama.toLowerCase().includes(kataNama) ||
        k.kode.toLowerCase().includes(kataNama) ||
        String(k.divisi || '').toLowerCase().includes(kataNama)
    )
  }

  return hasil
})

// Mengisi nama, kode, dan divisi karyawan secara otomatis saat dipilih dari DsCombobox
function pilihKaryawan(karyawanItem) {
  formPinjam.namaPeminjam = `${karyawanItem.nama} (${karyawanItem.kode})`
  formPinjam.kodeKaryawan = karyawanItem.kode
  formPinjam.divisi = karyawanItem.divisi
}

// Saat user mengetik di kolom divisi, reset karyawan terpilih jika divisinya sudah tidak cocok
function onInputDivisi() {
  const kataDivisi = String(formPinjam.divisi || '').trim().toLowerCase()
  if (karyawanTerpilih.value) {
    const divisiKaryawan = String(karyawanTerpilih.value.divisi || '').toLowerCase()
    if (!kataDivisi || !divisiKaryawan.includes(kataDivisi)) {
      formPinjam.namaPeminjam = ''
      formPinjam.kodeKaryawan = ''
    }
  }
}

// Mengisi kolom divisi dari pilihan DsCombobox dan mereset peminjam jika beda divisi
function pilihDivisi(divisiDipilih) {
  formPinjam.divisi = divisiDipilih
  if (karyawanTerpilih.value) {
    const divisiKaryawan = String(karyawanTerpilih.value.divisi || '').toLowerCase()
    if (divisiKaryawan !== String(divisiDipilih).toLowerCase()) {
      formPinjam.namaPeminjam = ''
      formPinjam.kodeKaryawan = ''
    }
  }
}

// Mencari data aset yang cocok dari teks input modal peminjaman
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

// Saat nama peminjam berubah: isi otomatis divisi jika cocok, tapi pertahankan filter divisi manual
watch(
  () => formPinjam.namaPeminjam,
  (nilaiBaru) => {
    const cocok = cariKaryawanDariInput(nilaiBaru)
    if (cocok) {
      formPinjam.kodeKaryawan = cocok.kode
      formPinjam.divisi = cocok.divisi
    } else if (formPinjam.kodeKaryawan) {
      formPinjam.kodeKaryawan = ''
      formPinjam.divisi = ''
    }
  }
)

// Mereset dan membuka modal Catat Peminjaman (opsional langsung mengisi aset yang diklik)
function bukaModalPinjam(asetAwal = null) {
  errorModal.value = ''
  pesanSukses.value = ''
  Object.assign(formPinjam, {
    inputAset: asetAwal ? `${asetAwal.id} - ${asetAwal.nama}` : '',
    kodeAset: asetAwal ? asetAwal.id : '',
    namaPeminjam: '',
    kodeKaryawan: '',
    divisi: '',
    tglPinjam: ambilTanggalHariIniLokal(),
    estimasiKembali: '',
    keperluan: ''
  })
  modalPinjamTerbuka.value = true
}

// Memvalidasi seluruh input modal lalu menyimpan transaksi peminjaman baru ke store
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
    errorModal.value = `Aset ${asetDipilih.nama} (${asetDipilih.id}) sedang berstatus ${asetDipilih.status}.`
    return
  }

  if (!karyawanTerpilih.value) {
    errorModal.value = 'Peminjam wajib dipilih dari daftar karyawan yang terdaftar.'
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

  const hasil = peminjamanStore.catatPeminjaman({
    kodeAset: asetDipilih.id,
    kodePeminjam: karyawanTerpilih.value.kode,
    namaPeminjam: karyawanTerpilih.value.nama,
    divisi: karyawanTerpilih.value.divisi,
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

// Membuka modal konfirmasi pengembalian untuk transaksi yang dipilih
function bukaModalKembali(transaksi) {
  pesanSukses.value = ''
  transaksiDipilih.value = transaksi
  const asetTerkait = asetStore.ambilAsetById(transaksi.kodeAset)
  formKembali.kondisi = asetTerkait ? asetTerkait.kondisi : 'Baik'
  formKembali.catatan = ''
  modalKembaliTerbuka.value = true
}

// Menyimpan pengembalian aset beserta kondisi fisik dan catatan pengembalian ke store
function simpanPengembalian() {
  if (!transaksiDipilih.value) return
  const catatanBersih = formKembali.catatan.trim()
  const namaAset = transaksiDipilih.value.namaAset
  const kodeAset = transaksiDipilih.value.kodeAset

  const hasil = peminjamanStore.kembalikanAset(
    transaksiDipilih.value.id,
    catatanBersih,
    formKembali.kondisi
  )

  if (hasil.sukses) {
    modalKembaliTerbuka.value = false
    pesanSukses.value =
      hasil.statusAset === 'Perbaikan'
        ? `Aset ${namaAset} (${kodeAset}) dikembalikan Rusak Berat dan masuk status Maintenance.`
        : `Aset ${namaAset} (${kodeAset}) telah ditandai Dikembalikan dan berstatus Tersedia.`
    transaksiDipilih.value = null
  }
}
</script>

<style scoped>
.modul-pinjam-wrap {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.modul-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.modul-badge-row {
  margin-bottom: 6px;
}

.modul-tag {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 999px;
  background-color: #fef3c7;
  color: #b45309;
  border: 1px solid #fde68a;
}

.modul-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}

.modul-subtitle {
  margin: 4px 0 0 0;
  font-size: 0.85rem;
  color: #64748b;
}

.modul-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.overdue-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 10px;
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.overdue-banner-left {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.overdue-icon {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background-color: #dc2626;
  color: #ffffff;
  font-weight: 800;
  font-size: 0.88rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}

.overdue-title {
  font-size: 0.86rem;
  font-weight: 700;
}

.overdue-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.overdue-chip-btn {
  background-color: #ffffff;
  color: #b91c1c;
  border: 1px solid #fca5a5;
  border-radius: 6px;
  padding: 4px 9px;
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.overdue-chip-btn:hover {
  background-color: #dc2626;
  border-color: #dc2626;
  color: #ffffff;
}

.modul-stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.modul-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.modul-panel {
  padding: 0 !important;
  overflow: hidden;
  min-width: 0;
}

.panel-head {
  padding: 18px 20px 14px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  border-bottom: 1px solid #f1f5f9;
}

.panel-title {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 700;
  color: #0f172a;
}

.panel-sub {
  margin: 3px 0 0 0;
  font-size: 0.78rem;
  color: #64748b;
}

.panel-search {
  width: 210px;
  max-width: 100%;
}

.panel-sub-search {
  padding: 12px 18px;
  border-bottom: 1px solid #f1f5f9;
}

.modul-table th,
.modul-table td {
  padding: 10px 10px;
  font-size: 0.79rem;
}

.col-aset-info {
  min-width: 130px;
  max-width: 180px;
}

.col-peminjam-info {
  min-width: 110px;
  max-width: 150px;
}

.peminjam-link {
  background: none;
  border: none;
  padding: 0;
  font-family: inherit;
  font-size: inherit;
  font-weight: 600;
  color: #2563eb;
  cursor: pointer;
  text-align: left;
}

.peminjam-link:hover {
  text-decoration: underline;
}

.aksi-inline {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-kembalikan-cepat {
  background-color: #dcfce7;
  color: #15803d;
  border: 1px solid #bbf7d0;
  border-radius: 6px;
  font-size: 0.73rem;
  font-weight: 600;
  padding: 4px 8px;
  cursor: pointer;
}

.btn-kembalikan-cepat:hover {
  background-color: #bbf7d0;
}

.ready-aset-list {
  display: flex;
  flex-direction: column;
  max-height: 360px;
  overflow-y: auto;
}

.ready-aset-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px;
  border-bottom: 1px solid #f1f5f9;
}

.ready-aset-row:last-child {
  border-bottom: none;
}

.ready-aset-info {
  min-width: 0;
}

.ready-aset-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: #0f172a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ready-aset-meta {
  font-size: 0.74rem;
  color: #64748b;
  margin-top: 2px;
}

.btn-pinjam-cepat {
  background-color: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 5px 10px;
  cursor: pointer;
  flex-shrink: 0;
}

.btn-pinjam-cepat:hover {
  background-color: #2563eb;
  color: #ffffff;
  border-color: #2563eb;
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

/* Isi Slot Item DsCombobox */
.combo-item-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.combo-item-title {
  font-size: 0.83rem;
  font-weight: 600;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.combo-item-sub {
  font-size: 0.72rem;
  line-height: 1.25;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.combo-item-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.quota-mini-pill {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 999px;
  white-space: nowrap;
}

.quota-mini-pill--ok {
  background-color: #f1f5f9;
  color: #475569;
}

.quota-mini-pill--warn {
  background-color: #fef3c7;
  color: #b45309;
}

.quota-mini-pill--full {
  background-color: #fee2e2;
  color: #b91c1c;
}

.combo-check {
  font-size: 0.78rem;
  font-weight: 700;
  color: #2563eb;
  flex-shrink: 0;
}

.quota-banner {
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.78rem;
  line-height: 1.45;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.quota-banner--info {
  background-color: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e3a8a;
}

.quota-banner--danger {
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.quota-banner-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.quota-banner-badge {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background-color: rgba(255, 255, 255, 0.75);
}

.quota-banner-list {
  font-size: 0.74rem;
}

.quota-banner-warn {
  font-size: 0.74rem;
  font-weight: 600;
}

/* Date Field dengan Tombol Kalender Eksplisit */
.date-field-wrap {
  position: relative !important;
  width: 100%;
  min-width: 0;
}

.date-field-wrap :deep(input[type='date']) {
  padding-right: 36px !important;
}

.date-field-wrap :deep(input[type='date']::-webkit-calendar-picker-indicator) {
  opacity: 0;
  position: absolute;
  right: 0;
  width: 34px;
  height: 100%;
  cursor: pointer;
}

.date-picker-btn {
  position: absolute !important;
  right: 8px;
  bottom: 7px;
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 4px;
  color: #475569;
  cursor: pointer;
  z-index: 2;
}

.date-picker-btn:hover {
  background-color: #f1f5f9;
  color: #2563eb;
}

@media (max-width: 1180px) {
  .modul-stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .modul-main-grid {
    grid-template-columns: 1fr;
  }
}

/* Responsif Layar HP (~375px - 640px) */
@media (max-width: 640px) {
  .modul-header {
    align-items: flex-start;
  }

  .modul-title {
    font-size: 1.1rem;
  }

  .modul-header-actions {
    width: 100%;
  }

  .modul-header-actions :deep(button) {
    flex: 1;
  }

  .panel-head {
    padding: 14px 16px;
  }

  .panel-search {
    width: 100%;
  }

  .panel-sub-search {
    padding: 10px 16px;
  }

  .ready-aset-row {
    padding: 11px 16px;
  }

  .form-row-2 {
    grid-template-columns: 1fr !important;
    gap: 12px;
  }
}
</style>