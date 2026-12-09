<template>
  <div class="page-section">
    <div class="page-header">
      <div>
        <h2 class="page-title">Data Karyawan ({{ daftarKaryawan.length }})</h2>
        <p class="page-subtitle">Kelola data karyawan, divisi, hak dan akses sistem</p>
      </div>
      <DsButton variant="primary" size="medium" @click="bukaModalTambah">+ Tambah Karyawan</DsButton>
    </div>

    <div class="filter-bar">
      <div class="filter-search">
        <DsInput v-model="kataKunci" placeholder="Cari nama / kode / email / alamat / role . . ." />
      </div>
      <div class="filter-select-row">
        <div class="filter-select">
          <DsSelect v-model="filterDivisi" :options="opsiFilterDivisi" />
        </div>
        <button
          v-if="isSuperadmin && adaFilterAktif"
          type="button"
          class="btn-reset-hp"
          @click="resetFilter"
        >
          Reset
        </button>
      </div>
    </div>

    <DsCard variant="outlined" class="table-card">
      <!-- State 1: Loading saat pertama buka atau saat menyaring data -->
      <div v-if="isLoading || isFiltering" class="loading-state">
        <p>{{ isLoading ? 'Memuat data karyawan...' : 'Menyaring data karyawan...' }}</p>
      </div>

      <!-- State 2: Empty State Informatif saat hasil filter/data kosong -->
      <div v-else-if="karyawanTersaring.length === 0" class="loading-state">
        <p class="font-semibold" style="color:#0f172a; margin-bottom:6px;">
          {{ daftarKaryawan.length === 0 ? 'Belum ada data karyawan terdaftar' : 'Karyawan tidak ditemukan' }}
        </p>
        <p style="margin-bottom:14px;">
          {{
            daftarKaryawan.length === 0
              ? 'Tambahkan data karyawan pertama untuk mulai mengatur hak akses sistem.'
              : `Tidak ada data yang cocok dengan kata kunci "${kataKunci}" atau divisi "${filterDivisi}".`
          }}
        </p>
        <div style="display:flex; justify-content:center; gap:8px;">
          <DsButton v-if="daftarKaryawan.length > 0" variant="secondary" size="small" @click="resetFilter">
            Reset Filter
          </DsButton>
          <DsButton variant="primary" size="small" @click="bukaModalTambah">
            + Tambah Karyawan
          </DsButton>
        </div>
      </div>

      <!-- State 3: Tabel Data Karyawan + Akun Email + Paginasi -->
      <div v-else>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>KODE</th>
                <th>NAMA, AKUN &amp; ALAMAT</th>
                <th>DIVISI</th>
                <th>ROLE</th>
                <th>AKSI</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in karyawanPerHalaman" :key="item.kode">
                <td class="font-semibold text-nowrap">{{ item.kode }}</td>
                <td>
                  <div class="cell-user">
                    <div class="cell-avatar">{{ item.nama.charAt(0).toUpperCase() }}</div>
                    <div>
                      <div class="font-semibold" style="color:#0f172a;">{{ item.nama }}</div>
                      <div style="font-size:0.78rem; color:#2563eb; font-weight:500;">
                        {{ item.email || `${item.kode.toLowerCase()}@simaset.id` }}
                      </div>
                      <div style="font-size:0.76rem; color:#64748b;">{{ item.alamat }}</div>
                    </div>
                  </div>
                </td>
                <td class="text-nowrap">{{ item.divisi }}</td>
                <td>
                  <span :class="['status-pill', warnaRole(item.role)]">• {{ item.role }}</span>
                </td>
                <td class="text-nowrap">
                  <button type="button" class="action-link" @click="bukaModalEdit(item)">Edit -&gt;</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <DsPagination
          v-model:currentPage="halamanAktif"
          :totalItems="karyawanTersaring.length"
          :perPage="itemPerHalaman"
          labelItem="Karyawan"
        />
      </div>
    </DsCard>

    <!-- Modal Tambah / Edit Karyawan -->
    <DsModal
      v-model="modalTerbuka"
      :title="modeEdit ? 'Edit Data Karyawan' : 'Tambah Data Karyawan'"
      subtitle="Lengkapi data karyawan, akun email login, divisi, dan hak akses sistem"
    >
      <form class="form-stack" @submit.prevent="simpanKaryawan">
        <!-- Pesan Error & Sukses di dalam Modal -->
        <div v-if="errorModal" class="alert-error">{{ errorModal }}</div>
        <div
          v-if="suksesModal"
          class="status-pill status-pill--green"
          style="margin-bottom:14px; border-radius:8px; padding:10px 12px;"
        >
          {{ suksesModal }}
        </div>

        <DsInput v-model="form.nama" label="Nama Lengkap" placeholder="Contoh: Rudi Seganata" />

        <div class="form-row-2">
          <DsInput
            v-model="form.kode"
            label="Kode Karyawan"
            placeholder="KRY-07"
            :disabled="modeEdit"
          />
          <DsInput
            v-model="form.email"
            label="Email Akun Login"
            type="email"
            placeholder="rudi@simaset.id"
          />
        </div>

        <div class="form-row-2">
          <DsSelect v-model="pilihanDivisiModal" label="Divisi" :options="opsiDivisiModal" />
          <DsSelect
            v-model="form.role"
            label="Hak Akses (Role)"
            :options="opsiRole"
            :disabled="sedangEditAkunSendiri"
          />
        </div>

        <p v-if="sedangEditAkunSendiri" class="role-lock-hint">
          Hak akses (Role) akun yang sedang dipakai login tidak dapat diubah sendiri untuk mencegah
          kehilangan akses Superadmin.
        </p>

        <DsInput
          v-if="pilihanDivisiModal === '__BARU__'"
          v-model="divisiBaru"
          label="Nama Divisi Baru"
          placeholder="Contoh: Divisi Operasional"
        />

        <div class="form-field">
          <label class="form-label">Alamat Lengkap</label>
          <textarea
            v-model="form.alamat"
            rows="2"
            class="form-textarea"
            placeholder="Tuliskan alamat tempat tinggal karyawan . . ."
          ></textarea>
        </div>

        <!-- Pengaturan Password & Hapus khusus saat Mode Edit -->
        <div v-if="modeEdit" class="security-box">
          <DsInput
            v-model="passwordBaru"
            label="Password Baru (Opsional — minimal 6 karakter jika diisi)"
            type="password"
            placeholder="Ketik sandi baru (min. 6 karakter)..."
          />
          <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <DsButton type="button" variant="warning" size="small" @click="resetPasswordKaryawan">
              Reset Sandi (123456)
            </DsButton>
            <DsButton type="button" variant="danger" size="small" @click="hapusKaryawan">
              Hapus Karyawan
            </DsButton>
          </div>
        </div>

        <div class="form-actions">
          <DsButton type="button" variant="secondary" size="medium" @click="modalTerbuka = false">Batal</DsButton>
          <DsButton type="submit" variant="primary" size="medium">Simpan Data</DsButton>
        </div>
      </form>
    </DsModal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useKaryawan } from '../composables/useKaryawan'
import { usePeminjamanStore } from '../stores/peminjamanStore'
import DsButton from '../components/Ds/DsButton.vue'
import DsCard from '../components/Ds/DsCard.vue'
import DsInput from '../components/Ds/DsInput.vue'
import DsSelect from '../components/Ds/DsSelect.vue'
import DsModal from '../components/Ds/DsModal.vue'
import DsPagination from '../components/Ds/DsPagination.vue'

// 1. Ambil state dan fungsi CRUD karyawan + store peminjaman
const {
  daftarKaryawan,
  daftarDivisiUnik,
  muatKaryawan,
  buatKodeOtomatis,
  tambahKaryawan,
  ubahKaryawan,
  hapusKaryawanByKode
} = useKaryawan()
const peminjamanStore = usePeminjamanStore()

// 2. State untuk loading, pencarian, filter divisi, dan paginasi tabel
const isLoading = ref(true)
const isFiltering = ref(false)
const kataKunci = ref('')
const filterDivisi = ref('Semua')
const karyawanTersaring = ref([])
const halamanAktif = ref(1)
const itemPerHalaman = 5

const isSuperadmin = computed(() => {
  const raw = sessionStorage.getItem('simaset_user')
  const user = raw ? JSON.parse(raw) : null
  return Boolean(user && String(user.role || '').toLowerCase() === 'superadmin')
})

const adaFilterAktif = computed(
  () => Boolean(kataKunci.value.trim()) || filterDivisi.value !== 'Semua'
)

// 3. State untuk kontrol modal (mode tambah/edit, pesan error/sukses, dan input khusus)
const modalTerbuka = ref(false)
const modeEdit = ref(false)
const kodeAsliEdit = ref('')
const roleAsliEdit = ref('Staff')
const pilihanDivisiModal = ref('Divisi IT')
const divisiBaru = ref('')
const passwordBaru = ref('')
const errorModal = ref('')
const suksesModal = ref('')

// Deteksi apakah Superadmin sedang mengedit akun miliknya sendiri
const sedangEditAkunSendiri = computed(() => {
  if (!modeEdit.value) return false
  const userAktif = JSON.parse(sessionStorage.getItem('simaset_user') || 'null')
  return Boolean(userAktif && userAktif.kode === kodeAsliEdit.value)
})

// 4. State objek form yang dipakai ulang antara mode Tambah dan Edit
const form = reactive({
  kode: '',
  nama: '',
  divisi: 'Divisi IT',
  role: 'Staff',
  alamat: '',
  email: '',
  password: '123456'
})

// 5. Pilihan hak akses untuk dropdown Role
const opsiRole = [
  { value: 'Staff', label: 'Staff (Karyawan Biasa)' },
  { value: 'Admin', label: 'Admin (Pengelola Aset)' },
  { value: 'Superadmin', label: 'Superadmin (Akses Penuh)' }
]

// 6. Fungsi menyaring data berdasarkan nama, kode, email, alamat, role, dan dropdown divisi
function jalankanFilter() {
  const query = kataKunci.value.trim().toLowerCase()
  karyawanTersaring.value = daftarKaryawan.value.filter((item) => {
    const emailItem = (item.email || `${item.kode.toLowerCase()}@simaset.id`).toLowerCase()
    const alamatItem = (item.alamat || '').toLowerCase()
    const roleItem = (item.role || '').toLowerCase()
    const cocokCari =
      item.nama.toLowerCase().includes(query) ||
      item.kode.toLowerCase().includes(query) ||
      emailItem.includes(query) ||
      alamatItem.includes(query) ||
      roleItem.includes(query)
    const cocokDivisi = filterDivisi.value === 'Semua' || item.divisi === filterDivisi.value
    return cocokCari && cocokDivisi
  })
  halamanAktif.value = 1
}

// 7. Fungsi reset filter untuk tombol di Empty State & tombol reset khusus HP
function resetFilter() {
  kataKunci.value = ''
  filterDivisi.value = 'Semua'
}

// 8. Muat data saat halaman pertama kali dibuka
onMounted(() => {
  setTimeout(() => {
    muatKaryawan()
    peminjamanStore.muatPeminjaman()
    jalankanFilter()
    isLoading.value = false
  }, 500)
})

// 9. Pantau perubahan input pencarian atau filter divisi (debounce 300ms)
let timerFilter = null
watch([kataKunci, filterDivisi], () => {
  isFiltering.value = true
  clearTimeout(timerFilter)
  timerFilter = setTimeout(() => {
    jalankanFilter()
    isFiltering.value = false
  }, 300)
})

// 10. Potong daftar karyawan tersaring sesuai halaman aktif (5 data per halaman)
const karyawanPerHalaman = computed(() => {
  const mulai = (halamanAktif.value - 1) * itemPerHalaman
  return karyawanTersaring.value.slice(mulai, mulai + itemPerHalaman)
})

// 11. Susun opsi dropdown filter (dengan jumlah karyawan tiap divisi) & dropdown divisi modal secara dinamis
const opsiFilterDivisi = computed(() => {
  const daftar = daftarKaryawan.value
  return [
    { value: 'Semua', label: `Divisi: Semua (${daftar.length})` },
    ...daftarDivisiUnik.value.map((d) => {
      const jumlah = daftar.filter((k) => k.divisi === d).length
      return { value: d, label: `${d} (${jumlah})` }
    })
  ]
})

const opsiDivisiModal = computed(() => [
  ...daftarDivisiUnik.value.map((d) => ({ value: d, label: d })),
  { value: '__BARU__', label: '+ Tambah Divisi Baru...' }
])

// 12. Tentukan warna badge pill berdasarkan role karyawan
function warnaRole(role) {
  if (role === 'Superadmin') return 'status-pill--blue'
  if (role === 'Admin') return 'status-pill--green'
  return 'status-pill--gray'
}

// 13. Buka modal untuk Tambah Karyawan & reset seluruh state form agar bersih
function bukaModalTambah() {
  modeEdit.value = false
  kodeAsliEdit.value = ''
  roleAsliEdit.value = 'Staff'
  errorModal.value = ''
  suksesModal.value = ''
  const kodeBaru = buatKodeOtomatis()
  Object.assign(form, {
    kode: kodeBaru,
    nama: '',
    role: 'Staff',
    alamat: '',
    email: `${kodeBaru.toLowerCase()}@simaset.id`,
    password: '123456'
  })
  pilihanDivisiModal.value = daftarDivisiUnik.value[0] || 'Divisi IT'
  divisiBaru.value = ''
  passwordBaru.value = ''
  modalTerbuka.value = true
}

// 14. Buka modal untuk Edit Karyawan & isi form dengan data karyawan yang diklik
function bukaModalEdit(item) {
  modeEdit.value = true
  kodeAsliEdit.value = item.kode
  roleAsliEdit.value = item.role
  errorModal.value = ''
  suksesModal.value = ''
  Object.assign(form, {
    ...item,
    email: item.email || `${item.kode.toLowerCase()}@simaset.id`,
    password: item.password || '123456'
  })
  pilihanDivisiModal.value = item.divisi
  divisiBaru.value = ''
  passwordBaru.value = ''
  modalTerbuka.value = true
}

// 15. Validasi dan simpan data (baik mode Tambah maupun mode Edit)
function simpanKaryawan() {
  errorModal.value = ''
  suksesModal.value = ''

  if (!form.nama.trim()) {
    errorModal.value = 'Nama lengkap karyawan wajib diisi.'
    return
  }
  if (!form.kode.trim()) {
    errorModal.value = 'Kode karyawan wajib diisi.'
    return
  }
  if (!form.email.trim() || !form.email.includes('@')) {
    errorModal.value = 'Alamat email akun wajib diisi dengan format yang benar.'
    return
  }

  const divisiFinal =
    pilihanDivisiModal.value === '__BARU__' ? divisiBaru.value.trim() : pilihanDivisiModal.value
  if (!divisiFinal) {
    errorModal.value = 'Nama divisi wajib dipilih atau diisi.'
    return
  }
  if (!form.alamat.trim()) {
    errorModal.value = 'Alamat lengkap karyawan wajib diisi.'
    return
  }

  // Jaga agar kode & role akun sendiri tidak berubah saat mode Edit
  if (modeEdit.value) {
    form.kode = kodeAsliEdit.value
    if (sedangEditAkunSendiri.value) {
      form.role = roleAsliEdit.value
    }
  } else {
    form.kode = form.kode.trim().toUpperCase()
  }

  // Cegah duplikat kode karyawan
  const kodeDuplikat = daftarKaryawan.value.some(
    (k) => k.kode.toLowerCase() === form.kode.toLowerCase() && k.kode !== kodeAsliEdit.value
  )
  if (kodeDuplikat) {
    errorModal.value = `Kode karyawan "${form.kode}" sudah digunakan. Gunakan kode lain.`
    return
  }

  // Cegah duplikat email akun antar karyawan
  const emailDuplikat = daftarKaryawan.value.some((k) => {
    const emailTersimpan = (k.email || `${k.kode.toLowerCase()}@simaset.id`).toLowerCase()
    return emailTersimpan === form.email.trim().toLowerCase() && k.kode !== kodeAsliEdit.value
  })
  if (emailDuplikat) {
    errorModal.value = `Email "${form.email}" sudah dipakai oleh karyawan lain.`
    return
  }

  form.nama = form.nama.trim()
  form.alamat = form.alamat.trim()
  form.divisi = divisiFinal

  if (modeEdit.value) {
    if (passwordBaru.value.trim()) {
      if (passwordBaru.value.trim().length < 6) {
        errorModal.value = 'Password baru minimal 6 karakter.'
        return
      }
      form.password = passwordBaru.value.trim()
    }
    const karyawanLama = daftarKaryawan.value.find((k) => k.kode === kodeAsliEdit.value)
    const namaLama = karyawanLama ? karyawanLama.nama : form.nama

    ubahKaryawan(kodeAsliEdit.value, form)
    peminjamanStore.sinkronkanKaryawan({
      kode: form.kode,
      namaLama,
      nama: form.nama,
      divisi: form.divisi
    })
    peminjamanStore.muatPeminjaman()

    // Sinkronkan sessionStorage & beritahu AppLayout jika akun sendiri diperbarui
    if (sedangEditAkunSendiri.value) {
      sessionStorage.setItem(
        'simaset_user',
        JSON.stringify({
          kode: form.kode,
          email: form.email.trim().toLowerCase(),
          nama: form.nama,
          role: form.role.toLowerCase(),
          jabatan: `${form.role} - ${form.divisi}`
        })
      )
      window.dispatchEvent(new Event('simaset-user-updated'))
    }
  } else {
    tambahKaryawan(form)
  }

  jalankanFilter()
  modalTerbuka.value = false
}

// 16. Reset password karyawan ke default "123456" dan tampilkan info di dalam modal
function resetPasswordKaryawan() {
  form.password = '123456'
  passwordBaru.value = ''
  errorModal.value = ''
  suksesModal.value = `Password ${form.nama} siap direset ke "123456". Klik "Simpan Data" untuk menerapkan.`
}

// 17. Hapus karyawan dengan proteksi akun login & peminjaman aktif
function hapusKaryawan() {
  const userAktif = JSON.parse(sessionStorage.getItem('simaset_user') || 'null')
  if (userAktif && userAktif.kode === kodeAsliEdit.value) {
    errorModal.value = 'Akun yang sedang dipakai login tidak dapat dihapus!'
    return
  }

  peminjamanStore.muatPeminjaman()
  const masihMeminjam = peminjamanStore.daftarPeminjaman.some(
    (p) => p.kodePeminjam === kodeAsliEdit.value && p.status === 'Dipinjamkan'
  )
  if (masihMeminjam) {
    errorModal.value = `Karyawan ${form.nama} tidak dapat dihapus karena masih memiliki aset yang sedang dipinjam.`
    return
  }

  if (!confirm(`Yakin ingin menghapus karyawan ${form.nama} (${form.kode})?`)) return
  hapusKaryawanByKode(kodeAsliEdit.value)
  jalankanFilter()
  modalTerbuka.value = false
}
</script>

<style scoped>
.cell-user { display: flex; align-items: center; gap: 12px; }
.cell-avatar { width: 36px; height: 36px; border-radius: 8px; background-color: #eff6ff; color: #2563eb; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.security-box { padding: 12px 14px; margin-bottom: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; }
.role-lock-hint {
  margin: -4px 0 4px 0;
  font-size: 0.78rem;
  color: #b45309;
  background-color: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  padding: 8px 12px;
  line-height: 1.45;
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