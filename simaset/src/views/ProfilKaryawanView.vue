<template>
  <div class="page-section">
    <!-- Tombol Kembali (tampil jika sedang melihat profil karyawan lain via /karyawan/:kode) -->
    <div v-if="!modeProfilSaya">
      <button type="button" class="back-link" @click="kembaliKeHalamanSebelumnya">
        &larr; {{ teksTombolKembali }}
      </button>
    </div>

    <!-- State Jika Data Karyawan Tidak Ditemukan -->
    <DsCard v-if="!karyawanTarget" variant="outlined" class="loading-state">
      <p class="font-semibold" style="color:#0f172a; margin-bottom:6px;">
        Data profil karyawan tidak ditemukan
      </p>
      <p style="margin-bottom:16px;">
        Profil karyawan dengan kode "{{ kodeTarget }}" tidak tersedia atau sudah dihapus.
      </p>
      <DsButton variant="primary" size="medium" @click="kembaliKeHalamanSebelumnya">
        Kembali
      </DsButton>
    </DsCard>

    <!-- Konten Utama Profil & Histori Peminjaman Karyawan -->
    <template v-else>
      <!-- Kartu Header Biodata Karyawan -->
      <DsCard variant="outlined" class="profil-header-card">
        <div class="profil-header-left">
          <div class="profil-avatar-lg">
            {{ karyawanTarget.nama.charAt(0).toUpperCase() }}
          </div>
          <div class="profil-main-info">
            <div class="profil-name-row">
              <h2 class="profil-name">{{ karyawanTarget.nama }}</h2>
              <span :class="['status-pill', warnaRole(karyawanTarget.role)]">
                • {{ labelRoleTampil(karyawanTarget.role) }}
              </span>
              <span v-if="modeProfilSaya" class="badge-akun-aktif">Akun Anda</span>
            </div>
            <p class="profil-meta">
              <strong>{{ karyawanTarget.kode }}</strong> &bull; {{ karyawanTarget.divisi }} &bull;
              <span style="color:#2563eb;">
                {{ karyawanTarget.email || `${karyawanTarget.kode.toLowerCase()}@simaset.id` }}
              </span>
            </p>
            <p v-if="karyawanTarget.alamat" class="profil-alamat">
              {{ karyawanTarget.alamat }}
            </p>
          </div>
        </div>
      </DsCard>

      <!-- 3 Kartu Statistik Peminjaman Karyawan -->
      <div class="profil-stats-grid">
        <DsStatCard
          label="Total Peminjaman"
          :value="riwayatKaryawan.length"
          desc="Seluruh riwayat transaksi"
          variant="blue"
        />
        <DsStatCard
          label="Sedang Dipinjam"
          :value="`${jumlahSedangDipinjam} / ${kuotaKaryawanTarget.batas}`"
          :desc="
            kuotaKaryawanTarget.penuh
              ? 'Kuota pinjam penuh (batas maksimal)'
              : `Sisa kuota peminjaman: ${kuotaKaryawanTarget.sisa} aset`
          "
          variant="yellow"
        />
        <DsStatCard
          label="Sudah Dikembalikan"
          :value="jumlahDikembalikan"
          desc="Transaksi selesai"
          variant="green"
        />
      </div>

      <!-- Bar Pencarian & Filter Riwayat Barang -->
      <div class="filter-bar">
        <div class="filter-search">
          <DsInput
            v-model="kataKunci"
            placeholder="Cari nama aset / kode aset / keperluan . . ."
          />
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

      <!-- Tabel Riwayat Barang yang Dipinjam Karyawan -->
      <DsCard variant="outlined" class="table-card">
        <div class="panel-header-profil">
          <div>
            <h3 class="panel-title-profil">
              Riwayat Barang yang Dipinjam ({{ riwayatTersaring.length }})
            </h3>
            <p class="panel-subtitle-profil">
              Daftar aset yang sedang maupun pernah dipinjam oleh {{ karyawanTarget.nama }}
            </p>
          </div>
        </div>

        <div v-if="riwayatTersaring.length === 0" class="loading-state">
          <p class="font-semibold" style="color:#0f172a; margin-bottom:6px;">
            {{
              riwayatKaryawan.length === 0
                ? 'Belum ada riwayat peminjaman barang'
                : 'Riwayat peminjaman tidak ditemukan'
            }}
          </p>
          <p style="margin-bottom:14px;">
            {{
              riwayatKaryawan.length === 0
                ? `${karyawanTarget.nama} belum tercatat meminjam aset perusahaan.`
                : `Tidak ada riwayat yang cocok dengan kata kunci "${kataKunci}" atau filter "${filterStatus}".`
            }}
          </p>
          <DsButton
            v-if="riwayatKaryawan.length > 0"
            variant="secondary"
            size="small"
            @click="resetFilter"
          >
            Reset Filter
          </DsButton>
        </div>

        <div v-else>
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ASET</th>
                  <th>KEPERLUAN &amp; CATATAN</th>
                  <th>TGL PINJAM</th>
                  <th>ESTIMASI / KEMBALI</th>
                  <th>STATUS</th>
                  <th>AKSI</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in riwayatPerHalaman" :key="item.id">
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
                    <div class="note-stack">
                      <div v-if="item.keperluan" class="note-box note-box--pinjam">
                        <strong>Keperluan:</strong> {{ item.keperluan }}
                      </div>
                      <div
                        v-if="item.status === 'Dikembalikan' && ambilCatatanKembali(item)"
                        class="note-box note-box--kembali"
                      >
                        <strong>Catatan Kembali:</strong> {{ ambilCatatanKembali(item) }}
                      </div>
                      <span
                        v-if="!item.keperluan && !(item.status === 'Dikembalikan' && ambilCatatanKembali(item))"
                        style="font-size:0.78rem; color:#94a3b8;"
                      >
                        -
                      </span>
                    </div>
                  </td>
                  <td class="text-nowrap" style="color:#64748b;">
                    {{ formatTanggal(item.tglPinjam) }}
                  </td>
                  <td class="text-nowrap" style="color:#64748b;">
                    <div v-if="item.status === 'Dikembalikan'">
                      <span style="color:#15803d; font-weight:600;">
                        {{ item.tglKembali ? formatTanggal(item.tglKembali) : '-' }}
                      </span>
                    </div>
                    <div v-else>
                      <span>
                        Est:
                        {{
                          item.estimasiKembali && item.estimasiKembali !== '-'
                            ? formatTanggal(item.estimasiKembali)
                            : '-'
                        }}
                      </span>
                    </div>
                  </td>
                  <td class="text-nowrap">
                    <span :class="['status-pill', warnaStatus(item.status)]">
                      • {{ item.status }}
                    </span>
                  </td>
                  <td class="text-nowrap">
                    <button
                      type="button"
                      class="action-link"
                      @click="router.push(`/aset/${item.kodeAset}`)"
                    >
                      Detail Aset -&gt;
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <DsPagination
            v-model:currentPage="halamanAktif"
            :totalItems="riwayatTersaring.length"
            :perPage="itemPerHalaman"
            labelItem="transaksi"
          />
        </div>
      </DsCard>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useKaryawan } from '../composables/useKaryawan'
import { usePeminjamanStore } from '../stores/peminjamanStore'
import { useFormat } from '../composables/useFormat'
import { useAuth, labelRoleTampil } from '../composables/useAuth'
import DsCard from '../components/Ds/DsCard.vue'
import DsButton from '../components/Ds/DsButton.vue'
import DsStatCard from '../components/Ds/DsStatCard.vue'
import DsInput from '../components/Ds/DsInput.vue'
import DsSelect from '../components/Ds/DsSelect.vue'
import DsPagination from '../components/Ds/DsPagination.vue'

// 1. Inisialisasi route, router, composables, & store
const route = useRoute()
const router = useRouter()
const { userAktif: userLogin, bisaKelolaKaryawan } = useAuth()
const { daftarKaryawan, muatKaryawan } = useKaryawan()
const peminjamanStore = usePeminjamanStore()
const { formatTanggal, warnaStatus } = useFormat()

// 2. Muat data karyawan dan peminjaman saat halaman dibuka + pastikan scroll berada di paling atas
onMounted(() => {
  window.scrollTo({ top: 0, behavior: 'auto' })
  muatKaryawan()
  peminjamanStore.muatPeminjaman()
})

// 3. Tentukan apakah halaman dibuka pada mode '/profil' (profil sendiri) atau '/karyawan/:kode'
const modeProfilSaya = computed(() => !route.params.kode)

const kodeTarget = computed(() => {
  if (route.params.kode) return String(route.params.kode).trim().toUpperCase()
  return userLogin.value?.kode ? String(userLogin.value.kode).trim().toUpperCase() : ''
})

// Cari profil karyawan lengkap dari daftarKaryawan (fallback ke data sessionStorage jika perlu)
const karyawanTarget = computed(() => {
  const cocok = daftarKaryawan.value.find(
    (k) => String(k.kode || '').trim().toUpperCase() === kodeTarget.value
  )
  if (cocok) return cocok

  if (modeProfilSaya.value && userLogin.value) {
    return {
      kode: userLogin.value.kode || '-',
      nama: userLogin.value.nama || 'Pengguna',
      email: userLogin.value.email || '-',
      divisi: userLogin.value.divisi || '-',
      role: userLogin.value.role || 'staff',
      alamat: ''
    }
  }
  return null
})

// 4. Navigasi tombol kembali sesuai asal halaman beserta posisi page & filter terakhir
const teksTombolKembali = computed(() => {
  if (route.query.from === 'modul-pinjam') return 'Kembali ke Modul Peminjaman'
  if (route.query.from === 'riwayat') return 'Kembali ke Riwayat Peminjaman'
  if (bisaKelolaKaryawan.value) return 'Kembali ke Data Karyawan'
  return 'Kembali ke Riwayat Peminjaman'
})

function kembaliKeHalamanSebelumnya() {
  const queryAsal = {}
  if (typeof route.query.page === 'string' && route.query.page) {
    queryAsal.page = route.query.page
  }
  if (typeof route.query.q === 'string' && route.query.q) {
    queryAsal.q = route.query.q
  }
  if (typeof route.query.divisi === 'string' && route.query.divisi) {
    queryAsal.divisi = route.query.divisi
  }
  if (typeof route.query.status === 'string' && route.query.status) {
    queryAsal.status = route.query.status
  }

  if (route.query.from === 'modul-pinjam') {
    router.push('/')
    return
  }
  if (route.query.from === 'riwayat') {
    router.push({ path: '/riwayat', query: queryAsal })
    return
  }
  if (bisaKelolaKaryawan.value) {
    router.push({ path: '/karyawan', query: queryAsal })
    return
  }
  router.push({ path: '/riwayat', query: queryAsal })
}

// 5. Ambil seluruh riwayat & kuota peminjaman aktif milik karyawan target
const riwayatKaryawan = computed(() => {
  if (!karyawanTarget.value) return []
  return peminjamanStore.riwayatPerKaryawan(
    karyawanTarget.value.kode,
    karyawanTarget.value.nama
  )
})

const kuotaKaryawanTarget = computed(() => {
  if (!karyawanTarget.value) {
    return {
      batas: peminjamanStore.batasMaksimalPinjam,
      jumlahAktif: 0,
      sisa: peminjamanStore.batasMaksimalPinjam,
      penuh: false,
      daftarAktif: []
    }
  }
  return peminjamanStore.cekKuotaKaryawan(
    karyawanTarget.value.kode,
    karyawanTarget.value.nama
  )
})

const jumlahSedangDipinjam = computed(
  () => riwayatKaryawan.value.filter((p) => p.status === 'Dipinjamkan').length
)

const jumlahDikembalikan = computed(
  () => riwayatKaryawan.value.filter((p) => p.status === 'Dikembalikan').length
)

// 6. Filter, pencarian, dan paginasi histori barang
const kataKunci = ref('')
const filterStatus = ref('Semua')
const halamanAktif = ref(1)
const itemPerHalaman = 5

const opsiFilterStatus = computed(() => [
  { value: 'Semua', label: `Status: Semua (${riwayatKaryawan.value.length})` },
  { value: 'Dipinjamkan', label: `Status: Dipinjamkan (${jumlahSedangDipinjam.value})` },
  { value: 'Dikembalikan', label: `Status: Dikembalikan (${jumlahDikembalikan.value})` }
])

const adaFilterAktif = computed(
  () => Boolean(kataKunci.value.trim()) || filterStatus.value !== 'Semua'
)

function ambilCatatanKembali(item) {
  if (!item) return ''
  return (item.catatanPengembalian || item.catatanKembali || item.catatan || '').trim()
}

const riwayatTersaring = computed(() => {
  const q = kataKunci.value.trim().toLowerCase()
  return riwayatKaryawan.value.filter((item) => {
    const cocokCari =
      item.namaAset.toLowerCase().includes(q) ||
      item.kodeAset.toLowerCase().includes(q) ||
      String(item.keperluan || '').toLowerCase().includes(q) ||
      ambilCatatanKembali(item).toLowerCase().includes(q)
    const cocokStatus = filterStatus.value === 'Semua' || item.status === filterStatus.value
    return cocokCari && cocokStatus
  })
})

watch([kataKunci, filterStatus, kodeTarget], () => {
  halamanAktif.value = 1
})

const riwayatPerHalaman = computed(() => {
  const mulai = (halamanAktif.value - 1) * itemPerHalaman
  return riwayatTersaring.value.slice(mulai, mulai + itemPerHalaman)
})

function resetFilter() {
  kataKunci.value = ''
  filterStatus.value = 'Semua'
}

function warnaRole(role) {
  const r = String(role || '').toLowerCase()
  if (r === 'superadmin') return 'status-pill--blue'
  if (r === 'admin_aset' || r === 'admin') return 'status-pill--green'
  if (r === 'admin_pinjam') return 'status-pill--yellow'
  if (r === 'admin_karyawan') return 'status-pill--purple'
  return 'status-pill--gray'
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

.profil-header-card {
  padding: 22px 24px;
  scroll-margin-top: 92px;
}

.profil-header-left {
  display: flex;
  align-items: center;
  gap: 18px;
}

.profil-avatar-lg {
  width: 60px;
  height: 60px;
  border-radius: 14px;
  background-color: #2563eb;
  color: #ffffff;
  font-size: 1.45rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.profil-main-info {
  min-width: 0;
  flex: 1;
}

.profil-name-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.profil-name {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}

.badge-akun-aktif {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  background-color: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}

.profil-meta {
  margin: 6px 0 0 0;
  font-size: 0.85rem;
  color: #475569;
}

.profil-alamat {
  margin: 4px 0 0 0;
  font-size: 0.8rem;
  color: #64748b;
}

.status-pill--purple {
  background-color: #f3e8ff;
  color: #7e22ce;
}

.profil-stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.panel-header-profil {
  padding: 18px 20px 12px 20px;
  border-bottom: 1px solid #f1f5f9;
}

.panel-title-profil {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 700;
  color: #0f172a;
}

.panel-subtitle-profil {
  margin: 3px 0 0 0;
  font-size: 0.8rem;
  color: #64748b;
}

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

.note-stack {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 200px;
}

.note-box {
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 0.74rem;
  line-height: 1.4;
}

.note-box--pinjam {
  background-color: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
}

.note-box--kembali {
  background-color: #f0fdf4;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.filter-select-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-reset-hp {
  display: none;
}

@media (max-width: 768px) {
  .profil-stats-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .profil-header-left {
    align-items: flex-start;
  }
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