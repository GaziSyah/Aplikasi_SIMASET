<template>
  <!-- Tampilan 1 Modul Terpadu Khusus Admin 2 (admin_pinjam) -->
  <ModulPeminjamanAdmin v-if="isAdminPeminjaman" />

  <!-- Tampilan Dashboard Ringkasan Standar untuk Superadmin, Admin Aset, Admin Karyawan, & Staff -->
  <div v-else class="dashboard-page">
    <!-- Header Baris Judul & Tombol Tambah Aset -->
    <div class="dash-header">
      <div>
        <h2 class="dash-title">Dashboard Ringkasan</h2>
        <p class="dash-subtitle">Pantau kondisi dan ketersediaan aset organisasi</p>
      </div>
      <DsButton
        v-if="bisaKelolaAset"
        variant="primary"
        size="medium"
        @click="router.push('/aset/tambah')"
      >
        + Tambah Aset
      </DsButton>
    </div>

    <!-- Banner Notifikasi Kondisi Barang Rusak & Maintenance (Khusus Superadmin & Admin Aset) -->
    <div
      v-if="tampilNotifKondisiAset && asetStore.totalNotifKondisi > 0"
      :class="[
        'kondisi-banner',
        asetStore.asetMaintenance.length > 0
          ? 'kondisi-banner--danger'
          : 'kondisi-banner--warning'
      ]"
    >
      <div class="kondisi-banner-left">
        <div class="kondisi-banner-icon">!</div>
        <div>
          <div class="kondisi-banner-title">
            Perhatian: {{ asetStore.totalNotifKondisi }} Aset Memerlukan Tindak Lanjut Kondisi
          </div>
          <div class="kondisi-banner-desc">
            <span>{{ ringkasanKondisiTeks }}</span>
            <span v-if="daftarNamaBermasalah"> — <strong>{{ daftarNamaBermasalah }}</strong></span>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="kondisi-banner-btn"
        @click="lihatAsetBermasalah"
      >
        Cek Aset -&gt;
      </button>
    </div>

    <!-- 4 Kartu Statistik Menggunakan Komponen Reusable DsStatCard -->
    <div class="dash-stats-grid">
      <DsStatCard
        label="Total Aset"
        :value="asetStore.totalAset"
        desc="Seluruh aset terdaftar"
        variant="blue"
      />
      <DsStatCard
        label="Tersedia"
        :value="asetStore.jumlahTersedia"
        desc="Siap dipinjamkan"
        variant="green"
      />
      <DsStatCard
        label="Dipinjamkan"
        :value="asetStore.jumlahDipinjam"
        desc="Sedang digunakan"
        variant="yellow"
      />
      <DsStatCard
        label="Maintenance"
        :value="asetStore.jumlahPerbaikan"
        desc="Dalam Perbaikan"
        variant="red"
      />
    </div>

    <!-- Grid Bawah 2 Kolom: Aktivitas Peminjaman Terbaru (Kiri) & Komposisi Status Aset (Kanan) -->
    <div class="dash-bottom-grid">
      <!-- Kolom Kiri: Transaksi Nyata dari peminjamanStore -->
      <DsCard variant="outlined" class="panel-card">
        <div class="panel-header">
          <h3 class="panel-title">Aktivitas Peminjaman Terbaru</h3>
          <button type="button" class="action-link" @click="router.push('/riwayat')">
            Lihat Semua -&gt;
          </button>
        </div>

        <div v-if="aktivitasTerbaru.length === 0" class="loading-state" style="padding:28px 20px;">
          <p style="margin:0; font-size:0.84rem;">Belum ada aktivitas peminjaman tercatat.</p>
        </div>

        <div v-else class="table-responsive">
          <table class="data-table dash-table">
            <thead>
              <tr>
                <th>ASET</th>
                <th>PEMINJAM</th>
                <th>TANGGAL</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in aktivitasTerbaru"
                :key="item.id"
                class="clickable-row"
                @click="router.push(`/aset/${item.kodeAset}`)"
              >
                <td>
                  <div class="aset-cell">
                    <div class="aset-thumb"></div>
                    <div>
                      <div class="font-semibold" style="color:#0f172a;">{{ item.namaAset }}</div>
                      <div style="font-size:0.74rem; color:#94a3b8;">{{ item.kodeAset }}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="font-semibold" style="color:#0f172a;">{{ item.namaPeminjam }}</div>
                  <div style="font-size:0.74rem; color:#94a3b8;">{{ item.divisi }}</div>
                </td>
                <td class="text-nowrap" style="color:#64748b;">
                  {{ formatTanggal(item.tglPinjam) }}
                </td>
                <td class="text-nowrap">
                  <span :class="['status-pill', warnaStatus(item.status)]">
                    • {{ item.status }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </DsCard>

      <!-- Kolom Kanan: Komposisi Status Aset -->
      <DsCard variant="outlined" class="panel-card komposisi-card">
        <h3 class="panel-title" style="margin-bottom:18px;">Komposisi Status Aset</h3>

        <div class="progress-group">
          <div class="progress-row">
            <div class="progress-label-row">
              <span class="font-semibold" style="color:#0f172a;">Tersedia</span>
              <span class="font-semibold" style="color:#0f172a;">{{ asetStore.jumlahTersedia }} aset</span>
            </div>
            <div class="progress-track">
              <div
                class="progress-fill progress-fill--green"
                :style="{ width: persenStatus(asetStore.jumlahTersedia) + '%' }"
              ></div>
            </div>
          </div>

          <div class="progress-row">
            <div class="progress-label-row">
              <span class="font-semibold" style="color:#0f172a;">Dipinjam</span>
              <span class="font-semibold" style="color:#0f172a;">{{ asetStore.jumlahDipinjam }} aset</span>
            </div>
            <div class="progress-track">
              <div
                class="progress-fill progress-fill--orange"
                :style="{ width: persenStatus(asetStore.jumlahDipinjam) + '%' }"
              ></div>
            </div>
          </div>

          <div class="progress-row">
            <div class="progress-label-row">
              <span class="font-semibold" style="color:#0f172a;">Maintenance</span>
              <span class="font-semibold" style="color:#0f172a;">{{ asetStore.jumlahPerbaikan }} aset</span>
            </div>
            <div class="progress-track">
              <div
                class="progress-fill progress-fill--red"
                :style="{ width: persenStatus(asetStore.jumlahPerbaikan) + '%' }"
              ></div>
            </div>
          </div>
        </div>

        <div v-if="asetStore.jumlahPerbaikan > 0" class="maintenance-alert">
          {{ asetStore.jumlahPerbaikan }} aset sedang dalam perbaikan
        </div>

        <div v-if="asetStore.asetRusakRingan.length > 0" class="rusak-ringan-alert">
          {{ asetStore.asetRusakRingan.length }} aset berstatus kondisi Rusak Ringan
        </div>
      </DsCard>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAsetStore } from '../stores/asetStore'
import { usePeminjamanStore } from '../stores/peminjamanStore'
import { useFormat } from '../composables/useFormat'
import { useAuth } from '../composables/useAuth'
import ModulPeminjamanAdmin from '../components/ModulPeminjamanAdmin.vue'
import DsCard from '../components/Ds/DsCard.vue'
import DsButton from '../components/Ds/DsButton.vue'
import DsStatCard from '../components/Ds/DsStatCard.vue'

// 1. Inisialisasi router, Pinia store, & composable
const router = useRouter()
const asetStore = useAsetStore()
const peminjamanStore = usePeminjamanStore()
const { formatTanggal, warnaStatus } = useFormat()
const { userAktif, bisaKelolaAset } = useAuth()

const isAdminPeminjaman = computed(() => userAktif.value?.role === 'admin_pinjam')
const tampilNotifKondisiAset = computed(() =>
  ['superadmin', 'admin_aset'].includes(userAktif.value?.role)
)

// 2. Muat data aset dan transaksi peminjaman saat halaman dibuka
onMounted(() => {
  asetStore.muatAset()
  peminjamanStore.muatPeminjaman()
})

// 3. Ringkasan teks banner notifikasi kondisi aset rusak / maintenance
const ringkasanKondisiTeks = computed(() => {
  const bagian = []
  if (asetStore.asetMaintenance.length > 0) {
    bagian.push(`${asetStore.asetMaintenance.length} aset dalam perbaikan / rusak berat`)
  }
  if (asetStore.asetRusakRingan.length > 0) {
    bagian.push(`${asetStore.asetRusakRingan.length} aset kondisi rusak ringan`)
  }
  return bagian.join(', ')
})

const daftarNamaBermasalah = computed(() => {
  const daftar = asetStore.asetBermasalah
  if (daftar.length === 0) return ''
  const tampil = daftar.slice(0, 3).map((item) => `${item.nama} (${item.id})`)
  const sisa = daftar.length - tampil.length
  return sisa > 0 ? `${tampil.join(', ')}, +${sisa} lainnya` : tampil.join(', ')
})

// Arahkan tombol Cek Aset ke filter gabungan PerluTindakLanjut (Maintenance + Rusak Ringan)
function lihatAsetBermasalah() {
  const adaMaintenance = asetStore.asetMaintenance.length > 0
  const adaRusakRingan = asetStore.asetRusakRingan.length > 0
  const statusFilter =
    adaMaintenance && adaRusakRingan
      ? 'PerluTindakLanjut'
      : adaMaintenance
        ? 'Perbaikan'
        : 'Rusak Ringan'

  router.push({
    path: '/aset',
    query: { status: statusFilter }
  })
}

// 4. Ambil maksimal 4 transaksi peminjaman terbaru & hitung persentase komposisi
const aktivitasTerbaru = computed(() => peminjamanStore.daftarPeminjaman.slice(0, 4))

function persenStatus(jumlah) {
  if (!asetStore.totalAset) return 0
  return Math.round((jumlah / asetStore.totalAset) * 100)
}
</script>

<style scoped>
.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.dash-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.dash-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: #334155;
}

.dash-subtitle {
  margin: 4px 0 0 0;
  font-size: 0.85rem;
  color: #64748b;
}

/* Banner Notifikasi Kondisi Aset Rusak & Maintenance */
.kondisi-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 18px;
  border-radius: 10px;
  border: 1px solid transparent;
  flex-wrap: wrap;
}

.kondisi-banner--danger {
  background-color: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}

.kondisi-banner--warning {
  background-color: #fffbeb;
  border-color: #fde68a;
  color: #92400e;
}

.kondisi-banner-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex: 1;
}

.kondisi-banner-icon {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  font-weight: 800;
  font-size: 0.92rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.kondisi-banner--danger .kondisi-banner-icon {
  background-color: #dc2626;
  color: #ffffff;
}

.kondisi-banner--warning .kondisi-banner-icon {
  background-color: #f59e0b;
  color: #ffffff;
}

.kondisi-banner-title {
  font-size: 0.88rem;
  font-weight: 700;
  line-height: 1.3;
}

.kondisi-banner-desc {
  margin-top: 2px;
  font-size: 0.8rem;
  line-height: 1.4;
  opacity: 0.92;
}

.kondisi-banner-btn {
  padding: 7px 13px;
  border-radius: 7px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: opacity 0.15s ease;
}

.kondisi-banner--danger .kondisi-banner-btn {
  background-color: #dc2626;
  border: 1px solid #b91c1c;
  color: #ffffff;
}

.kondisi-banner--warning .kondisi-banner-btn {
  background-color: #d97706;
  border: 1px solid #b45309;
  color: #ffffff;
}

.kondisi-banner-btn:hover {
  opacity: 0.9;
}

.dash-stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.dash-bottom-grid {
  display: grid;
  grid-template-columns: 1.85fr 1fr;
  gap: 20px;
  align-items: start;
}

.panel-card {
  padding: 0 !important;
  overflow: hidden;
  min-width: 0;
}

.panel-header {
  padding: 18px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel-title {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 700;
  color: #0f172a;
}

.dash-table th,
.dash-table td {
  padding: 12px 12px;
  font-size: 0.82rem;
}

.clickable-row {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.clickable-row:hover {
  background-color: #f8fafc;
}

.aset-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.aset-thumb {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background-color: #eff6ff;
  flex-shrink: 0;
}

.komposisi-card {
  padding: 20px !important;
}

.progress-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.progress-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.progress-label-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
}

.progress-track {
  width: 100%;
  height: 7px;
  background-color: #e2e8f0;
  border-radius: 999px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.3s ease;
}

.progress-fill--green {
  background-color: #16a34a;
}

.progress-fill--orange {
  background-color: #d97706;
}

.progress-fill--red {
  background-color: #dc2626;
}

.maintenance-alert {
  margin-top: 20px;
  padding: 12px 14px;
  background-color: #fef2f2;
  color: #dc2626;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 500;
}

.rusak-ringan-alert {
  margin-top: 10px;
  padding: 11px 14px;
  background-color: #fffbeb;
  color: #b45309;
  border: 1px solid #fde68a;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 500;
}

@media (max-width: 1100px) {
  .dash-stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .dash-bottom-grid {
    grid-template-columns: 1fr;
  }
}
</style>