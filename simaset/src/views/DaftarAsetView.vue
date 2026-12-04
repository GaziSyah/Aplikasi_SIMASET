<template>
  <div class="page-section">
    <!-- Header Judul & Tombol Tambah Aset (Khusus Admin & Superadmin) -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Daftar Aset</h2>
        <p class="page-subtitle">Kelola seluruh aset beserta status ketersediaannya</p>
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

    <!-- Bar Pencarian & Filter Status (Sesuai Figma Frame 2) -->
    <div class="filter-bar">
      <div class="filter-search">
        <DsInput v-model="kataKunci" placeholder="Cari nama aset . . ." />
      </div>
      <div class="filter-select">
        <DsSelect v-model="filterStatus" :options="opsiFilterStatus" />
      </div>
    </div>

    <!-- Kartu Tabel Data Aset -->
    <DsCard variant="outlined" class="table-card">
      <!-- State 1: Loading saat pertama buka atau saat menyaring -->
      <div v-if="isLoading || isFiltering" class="loading-state">
        <p>{{ isLoading ? 'Memuat daftar aset...' : 'Menyaring data aset...' }}</p>
      </div>

      <!-- State 2: Empty State Informatif jika hasil kosong -->
      <div v-else-if="asetTersaring.length === 0" class="loading-state">
        <p class="font-semibold" style="color:#0f172a; margin-bottom:6px;">
          {{ asetStore.daftarAset.length === 0 ? 'Belum ada data aset terdaftar' : 'Aset tidak ditemukan' }}
        </p>
        <p style="margin-bottom:14px;">
          {{
            asetStore.daftarAset.length === 0
              ? 'Tambahkan aset pertama perusahaan untuk mulai mengelola inventaris.'
              : `Tidak ada aset yang cocok dengan kata kunci "${kataKunci}" atau status "${filterStatus}".`
          }}
        </p>
        <div style="display:flex; justify-content:center; gap:8px;">
          <DsButton
            v-if="asetStore.daftarAset.length > 0"
            variant="secondary"
            size="small"
            @click="resetFilter"
          >
            Reset Filter
          </DsButton>
          <DsButton
            v-if="bisaKelolaAset"
            variant="primary"
            size="small"
            @click="router.push('/aset/tambah')"
          >
            + Tambah Aset
          </DsButton>
        </div>
      </div>

      <!-- State 3: Tabel Aset + Paginasi -->
      <div v-else>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>KODE</th>
                <th>NAMA ASET</th>
                <th>KATEGORI</th>
                <th>STATUS</th>
                <th>AKSI</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in asetPerHalaman" :key="item.id">
                <td class="font-semibold text-nowrap">{{ item.id }}</td>
                <td>
                  <div class="aset-item-cell">
                    <div class="aset-thumb-box"></div>
                    <div>
                      <div class="font-semibold" style="color:#0f172a;">{{ item.nama }}</div>
                      <div style="font-size:0.76rem; color:#94a3b8;">{{ item.lokasi }}</div>
                    </div>
                  </div>
                </td>
                <td class="text-nowrap">{{ item.kategori }}</td>
                <td class="text-nowrap">
                  <span :class="['status-pill', warnaStatus(item.status)]">
                    • {{ labelStatus(item.status) }}
                  </span>
                </td>
                <td class="text-nowrap">
                  <button
                    type="button"
                    class="action-link"
                    @click="router.push(`/aset/${item.id}`)"
                  >
                    Detail -&gt;
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <DsPagination
          v-model:currentPage="halamanAktif"
          :totalItems="asetTersaring.length"
          :perPage="itemPerHalaman"
          labelItem="aset"
        />
      </div>
    </DsCard>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAsetStore } from '../stores/asetStore'
import DsButton from '../components/Ds/DsButton.vue'
import DsCard from '../components/Ds/DsCard.vue'
import DsInput from '../components/Ds/DsInput.vue'
import DsSelect from '../components/Ds/DsSelect.vue'
import DsPagination from '../components/Ds/DsPagination.vue'

// 1. Inisialisasi router & Pinia store aset
const router = useRouter()
const asetStore = useAsetStore()

// 2. Cek hak akses role user login (Admin & Superadmin bisa tambah aset)
const bisaKelolaAset = computed(() => {
  const raw = sessionStorage.getItem('simaset_user')
  const user = raw ? JSON.parse(raw) : null
  return user && ['superadmin', 'admin'].includes(user.role)
})

// 3. State untuk loading, pencarian, filter status, dan paginasi
const isLoading = ref(true)
const isFiltering = ref(false)
const kataKunci = ref('')
const filterStatus = ref('Semua')
const asetTersaring = ref([])
const halamanAktif = ref(1)
const itemPerHalaman = 5

// 4. Pilihan dropdown status sesuai status aset di store
const opsiFilterStatus = [
  { value: 'Semua', label: 'Status: Semua' },
  { value: 'Tersedia', label: 'Status: Tersedia' },
  { value: 'Dipinjam', label: 'Status: Dipinjam' },
  { value: 'Perbaikan', label: 'Status: Maintenance' }
]

// 5. Fungsi penyaring daftar aset berdasarkan nama, kode, kategori, lokasi, dan status
function jalankanFilter() {
  const query = kataKunci.value.trim().toLowerCase()
  asetTersaring.value = asetStore.daftarAset.filter((item) => {
    const cocokCari =
      item.nama.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query) ||
      item.kategori.toLowerCase().includes(query) ||
      item.lokasi.toLowerCase().includes(query)
    const cocokStatus = filterStatus.value === 'Semua' || item.status === filterStatus.value
    return cocokCari && cocokStatus
  })
  halamanAktif.value = 1
}

// 6. Reset pencarian & filter status
function resetFilter() {
  kataKunci.value = ''
  filterStatus.value = 'Semua'
}

// 7. Muat data aset dari Pinia store saat halaman pertama dibuka
onMounted(() => {
  setTimeout(() => {
    asetStore.muatAset()
    jalankanFilter()
    isLoading.value = false
  }, 300)
})

// 8. Pantau perubahan kata kunci & dropdown status (debounce 250ms)
let timerFilter = null
watch([kataKunci, filterStatus], () => {
  isFiltering.value = true
  clearTimeout(timerFilter)
  timerFilter = setTimeout(() => {
    jalankanFilter()
    isFiltering.value = false
  }, 250)
})

// 9. Potong data untuk halaman paginasi aktif (5 aset per halaman)
const asetPerHalaman = computed(() => {
  const mulai = (halamanAktif.value - 1) * itemPerHalaman
  return asetTersaring.value.slice(mulai, mulai + itemPerHalaman)
})

// 10. Mapping warna & label badge status aset sesuai Figma
function warnaStatus(status) {
  if (status === 'Tersedia') return 'status-pill--green'
  if (status === 'Dipinjam') return 'status-pill--yellow'
  return 'status-pill--red'
}

function labelStatus(status) {
  return status === 'Perbaikan' ? 'Maintenance' : status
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
</style>