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
          v-if="bisaKelolaKaryawan && adaFilterAktif"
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
                  <span :class="['status-pill', warnaRole(item.role)]">• {{ labelRoleTampil(item.role) }}</span>
                </td>
                <td class="text-nowrap">
                  <div class="action-group">
                    <button
                      type="button"
                      class="action-link action-link--secondary"
                      @click="bukaHistoriKaryawan(item.kode)"
                    >
                      Histori
                      <span
                        v-if="jumlahPinjamAktif(item) > 0"
                        class="pinjam-aktif-chip"
                        :title="`${jumlahPinjamAktif(item)} aset sedang dipinjam`"
                      >
                        {{ jumlahPinjamAktif(item) }}
                      </span>
                    </button>
                    <button type="button" class="action-link" @click="bukaModalEdit(item)">
                      Edit -&gt;
                    </button>
                  </div>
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
            placeholder="KRY-08"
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
          <DsCombobox
            v-model="form.divisi"
            label="Divisi"
            placeholder="Pilih / ketik divisi . . ."
            aria-label="Tampilkan daftar divisi"
            :items="divisiSaranTersaring"
            @select="pilihDivisi"
          >
            <template #empty>
              Divisi baru <strong>"{{ form.divisi.trim() }}"</strong> akan otomatis ditambahkan saat disimpan.
            </template>
          </DsCombobox>

          <DsSelect
            v-model="form.role"
            label="Hak Akses (Role)"
            :options="opsiRoleTersedia"
            :disabled="kunciDropdownRole"
          />
        </div>

        <p v-if="kunciDropdownRole" class="role-lock-hint">
          {{ pesanKunciRole }}
        </p>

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
          <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-top:10px;">
            <DsButton type="button" variant="warning" size="small" @click="resetPasswordKaryawan">
              Reset Sandi (123456)
            </DsButton>
            <DsButton
              type="button"
              variant="danger"
              size="small"
              :disabled="adalahAdminTerakhirRoleIni"
              :title="
                adalahAdminTerakhirRoleIni
                  ? `Minimal harus ada 1 akun ${labelRoleTampil(roleAsliEdit)} aktif`
                  : 'Hapus karyawan ini'
              "
              @click="hapusKaryawan"
            >
              Hapus Karyawan
            </DsButton>
          </div>
          <p v-if="adalahAdminTerakhirRoleIni" class="delete-lock-hint">
            Akun ini adalah satu-satunya <strong>{{ labelRoleTampil(roleAsliEdit) }}</strong> yang aktif (1 orang). Tambahkan karyawan baru dengan role ini terlebih dahulu jika ingin menghapus atau mengganti rolenya.
          </p>
        </div>

        <div class="form-actions">
          <DsButton type="button" variant="secondary" size="medium" @click="modalTerbuka = false">Batal</DsButton>
          <DsButton type="submit" variant="primary" size="medium">Simpan Data</DsButton>
        </div>
      </form>
    </DsModal>

    <!-- Modal Konfirmasi Hapus Karyawan -->
    <DsModal
      v-model="modalHapusTerbuka"
      title="Hapus Karyawan?"
      subtitle="Data karyawan yang dihapus tidak dapat dikembalikan lagi."
    >
      <div class="hapus-confirm-box">
        <p class="hapus-confirm-text">
          Yakin ingin menghapus karyawan <strong>{{ form.nama }}</strong> ({{ form.kode }})?
        </p>
      </div>

      <div class="form-actions">
        <DsButton
          type="button"
          variant="secondary"
          size="medium"
          @click="modalHapusTerbuka = false"
        >
          Batal
        </DsButton>
        <DsButton
          type="button"
          variant="danger"
          size="medium"
          @click="eksekusiHapusKaryawan"
        >
          Ya, Hapus Karyawan
        </DsButton>
      </div>
    </DsModal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth, labelRoleTampil } from '../composables/useAuth'
import { useKaryawan } from '../composables/useKaryawan'
import { usePeminjamanStore } from '../stores/peminjamanStore'
import DsButton from '../components/Ds/DsButton.vue'
import DsCard from '../components/Ds/DsCard.vue'
import DsInput from '../components/Ds/DsInput.vue'
import DsSelect from '../components/Ds/DsSelect.vue'
import DsCombobox from '../components/Ds/DsCombobox.vue'
import DsModal from '../components/Ds/DsModal.vue'
import DsPagination from '../components/Ds/DsPagination.vue'

// 1. Ambil route, router, composable auth & karyawan, serta store peminjaman
const route = useRoute()
const router = useRouter()
const { userAktif, roleAktif, bisaKelolaKaryawan } = useAuth()
const {
  daftarKaryawan,
  daftarDivisiUnik,
  muatKaryawan,
  isRoleAdminWajibAda,
  hitungJumlahRole,
  buatKodeOtomatis,
  tambahKaryawan,
  ubahKaryawan,
  hapusKaryawanByKode
} = useKaryawan()
const peminjamanStore = usePeminjamanStore()

// 2. State untuk loading, pencarian, filter divisi, dan paginasi tabel (dipulihkan dari URL query)
const isLoading = ref(true)
const isFiltering = ref(false)
const kataKunci = ref(typeof route.query.q === 'string' ? route.query.q : '')
const filterDivisi = ref(typeof route.query.divisi === 'string' ? route.query.divisi : 'Semua')
const karyawanTersaring = ref([])
const halamanAwalQuery = Number(route.query.page)
const halamanAktif = ref(Number.isInteger(halamanAwalQuery) && halamanAwalQuery > 0 ? halamanAwalQuery : 1)
const itemPerHalaman = 5

const adaFilterAktif = computed(
  () => Boolean(kataKunci.value.trim()) || filterDivisi.value !== 'Semua'
)

function jumlahPinjamAktif(karyawan) {
  return peminjamanStore.peminjamanAktifByKaryawan(karyawan.kode, karyawan.nama).length
}

function susunQueryHalaman() {
  const query = {}
  if (halamanAktif.value > 1) query.page = String(halamanAktif.value)
  if (kataKunci.value.trim()) query.q = kataKunci.value.trim()
  if (filterDivisi.value !== 'Semua') query.divisi = filterDivisi.value
  return query
}

function bukaHistoriKaryawan(kodeKaryawan) {
  router.push({
    path: `/karyawan/${kodeKaryawan}`,
    query: susunQueryHalaman()
  })
}

watch(halamanAktif, () => {
  if (isLoading.value) return
  router.replace({ query: susunQueryHalaman() })
})

// 3. State untuk kontrol modal (mode tambah/edit, konfirmasi hapus, proteksi role minimal 1 orang, & input khusus)
const modalTerbuka = ref(false)
const modalHapusTerbuka = ref(false)
const modeEdit = ref(false)
const kodeAsliEdit = ref('')
const roleAsliEdit = ref('staff')
const passwordBaru = ref('')
const errorModal = ref('')
const suksesModal = ref('')

// Deteksi apakah user sedang mengedit akun miliknya sendiri
const sedangEditAkunSendiri = computed(() => {
  if (!modeEdit.value) return false
  return Boolean(userAktif.value && userAktif.value.kode === kodeAsliEdit.value)
})

// Deteksi apakah akun yang diedit merupakan satu-satunya pemegang role admin tersebut
const adalahAdminTerakhirRoleIni = computed(() => {
  if (!modeEdit.value) return false
  const roleTarget = String(roleAsliEdit.value || 'staff').toLowerCase()
  return isRoleAdminWajibAda(roleTarget) && hitungJumlahRole(roleTarget) <= 1
})

// Kunci dropdown role jika edit akun sendiri, edit Superadmin oleh non-Superadmin, atau admin terakhir
const kunciDropdownRole = computed(() => {
  if (!modeEdit.value) return false
  if (sedangEditAkunSendiri.value) return true
  if (roleAktif.value !== 'superadmin' && String(roleAsliEdit.value).toLowerCase() === 'superadmin') {
    return true
  }
  if (adalahAdminTerakhirRoleIni.value) return true
  return false
})

const pesanKunciRole = computed(() => {
  if (sedangEditAkunSendiri.value) {
    return 'Hak akses (Role) akun yang sedang dipakai login tidak dapat diubah sendiri untuk mencegah kehilangan akses.'
  }
  if (roleAktif.value !== 'superadmin' && String(roleAsliEdit.value).toLowerCase() === 'superadmin') {
    return 'Akun Superadmin hanya dapat diubah hak aksesnya oleh sesama Superadmin.'
  }
  if (adalahAdminTerakhirRoleIni.value) {
    return `Hak akses (Role) dikunci karena saat ini hanya ada 1 akun ${labelRoleTampil(roleAsliEdit.value)} yang aktif.`
  }
  return ''
})

// 4. State objek form yang dipakai ulang antara mode Tambah dan Edit
const form = reactive({
  kode: '',
  nama: '',
  divisi: '',
  role: 'staff',
  alamat: '',
  email: '',
  password: '123456'
})

// Helper merapikan teks & mencegah duplikat beda huruf besar/kecil pada divisi
function rapikanNilaiDenganDaftar(nilaiInput, daftarAcuan) {
  const bersih = String(nilaiInput || '').trim().replace(/\s+/g, ' ')
  if (!bersih) return ''
  const sama = daftarAcuan.find((item) => item.toLowerCase() === bersih.toLowerCase())
  return sama || bersih
}

// Saran divisi untuk DsCombobox di dalam modal Tambah / Edit Karyawan
const divisiSaranTersaring = computed(() => {
  const kata = String(form.divisi || '').trim().toLowerCase()
  if (!kata) return daftarDivisiUnik.value
  const persisSama = daftarDivisiUnik.value.some((d) => d.toLowerCase() === kata)
  if (persisSama) return daftarDivisiUnik.value
  return daftarDivisiUnik.value.filter((d) => d.toLowerCase().includes(kata))
})

function pilihDivisi(divisiDipilih) {
  form.divisi = divisiDipilih
}

// 5. Pilihan hak akses untuk dropdown Role (Admin 3 tidak bisa membuat akun Superadmin baru)
const opsiRole = [
  { value: 'staff', label: 'Staff (Karyawan Biasa)' },
  { value: 'admin_aset', label: 'Admin 1 — Kelola Aset' },
  { value: 'admin_pinjam', label: 'Admin 2 — Kelola Peminjaman' },
  { value: 'admin_karyawan', label: 'Admin 3 — Kelola Karyawan' },
  { value: 'superadmin', label: 'Superadmin (Akses Penuh)' }
]

const opsiRoleTersedia = computed(() => {
  if (roleAktif.value === 'superadmin' || String(roleAsliEdit.value).toLowerCase() === 'superadmin') {
    return opsiRole
  }
  return opsiRole.filter((item) => item.value !== 'superadmin')
})

// 6. Fungsi menyaring data (pertahankanHalaman = true agar setelah simpan Edit tetap di halaman asal)
function jalankanFilter(pertahankanHalaman = false) {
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

  if (pertahankanHalaman) {
    const totalHalaman = Math.max(1, Math.ceil(karyawanTersaring.value.length / itemPerHalaman))
    if (halamanAktif.value > totalHalaman) {
      halamanAktif.value = totalHalaman
    }
  } else {
    halamanAktif.value = 1
  }
  router.replace({ query: susunQueryHalaman() })
}

// 7. Fungsi reset filter untuk tombol di Empty State & tombol reset khusus HP
function resetFilter() {
  kataKunci.value = ''
  filterDivisi.value = 'Semua'
}

// 8. Muat data saat halaman pertama kali dibuka sambil memulihkan halaman aktif dari URL
onMounted(() => {
  setTimeout(() => {
    muatKaryawan()
    peminjamanStore.muatPeminjaman()
    jalankanFilter(true)
    isLoading.value = false
  }, 500)
})

// 9. Pantau perubahan input pencarian atau filter divisi (debounce 300ms)
let timerFilter = null
watch([kataKunci, filterDivisi], () => {
  isFiltering.value = true
  clearTimeout(timerFilter)
  timerFilter = setTimeout(() => {
    jalankanFilter(false)
    isFiltering.value = false
  }, 300)
})

// 10. Potong daftar karyawan tersaring sesuai halaman aktif (5 data per halaman)
const karyawanPerHalaman = computed(() => {
  const mulai = (halamanAktif.value - 1) * itemPerHalaman
  return karyawanTersaring.value.slice(mulai, mulai + itemPerHalaman)
})

// 11. Susun opsi dropdown filter (dengan jumlah karyawan tiap divisi) secara dinamis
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

// 12. Tentukan warna badge pill berdasarkan role karyawan
function warnaRole(role) {
  const r = String(role || '').toLowerCase()
  if (r === 'superadmin') return 'status-pill--blue'
  if (r === 'admin_aset' || r === 'admin') return 'status-pill--green'
  if (r === 'admin_pinjam') return 'status-pill--yellow'
  if (r === 'admin_karyawan') return 'status-pill--purple'
  return 'status-pill--gray'
}

// 13. Buka modal untuk Tambah Karyawan & reset seluruh state form agar bersih
function bukaModalTambah() {
  modeEdit.value = false
  kodeAsliEdit.value = ''
  roleAsliEdit.value = 'staff'
  errorModal.value = ''
  suksesModal.value = ''
  modalHapusTerbuka.value = false
  const kodeBaru = buatKodeOtomatis()
  Object.assign(form, {
    kode: kodeBaru,
    nama: '',
    divisi: '',
    role: 'staff',
    alamat: '',
    email: `${kodeBaru.toLowerCase()}@simaset.id`,
    password: '123456'
  })
  passwordBaru.value = ''
  modalTerbuka.value = true
}

// 14. Buka modal untuk Edit Karyawan & isi form dengan data karyawan yang diklik
function bukaModalEdit(item) {
  modeEdit.value = true
  kodeAsliEdit.value = item.kode
  roleAsliEdit.value = String(item.role || 'staff').toLowerCase()
  errorModal.value = ''
  suksesModal.value = ''
  modalHapusTerbuka.value = false
  Object.assign(form, {
    ...item,
    role: String(item.role || 'staff').toLowerCase(),
    email: item.email || `${item.kode.toLowerCase()}@simaset.id`,
    password: item.password || '123456'
  })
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

  const divisiFinal = rapikanNilaiDenganDaftar(form.divisi, daftarDivisiUnik.value)
  if (!divisiFinal) {
    errorModal.value = 'Nama divisi wajib dipilih atau diisi.'
    return
  }
  if (!form.alamat.trim()) {
    errorModal.value = 'Alamat lengkap karyawan wajib diisi.'
    return
  }

  // Jaga agar kode & role yang dikunci tidak berubah saat mode Edit
  if (modeEdit.value) {
    form.kode = kodeAsliEdit.value
    if (kunciDropdownRole.value) {
      form.role = roleAsliEdit.value
    }
  } else {
    form.kode = form.kode.trim().toUpperCase()
    if (roleAktif.value !== 'superadmin' && String(form.role).toLowerCase() === 'superadmin') {
      form.role = 'staff'
    }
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

    const hasilUbah = ubahKaryawan(kodeAsliEdit.value, form)
    if (!hasilUbah.sukses) {
      errorModal.value = hasilUbah.pesan
      return
    }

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
          jabatan: `${labelRoleTampil(form.role)} - ${form.divisi}`
        })
      )
      window.dispatchEvent(new Event('simaset-user-updated'))
    }
    jalankanFilter(true)
  } else {
    tambahKaryawan(form)
    jalankanFilter(true)
    const totalHalamanBaru = Math.max(1, Math.ceil(karyawanTersaring.value.length / itemPerHalaman))
    halamanAktif.value = totalHalamanBaru
  }

  modalTerbuka.value = false
}

// 16. Reset password karyawan ke default "123456" dan tampilkan info di dalam modal
function resetPasswordKaryawan() {
  form.password = '123456'
  passwordBaru.value = ''
  errorModal.value = ''
  suksesModal.value = `Password ${form.nama} siap direset ke "123456". Klik "Simpan Data" untuk menerapkan.`
}

// 17. Validasi proteksi sebelum membuka modal konfirmasi hapus karyawan
function hapusKaryawan() {
  if (sedangEditAkunSendiri.value) {
    errorModal.value = 'Akun yang sedang dipakai login tidak dapat dihapus!'
    return
  }

  if (roleAktif.value !== 'superadmin' && String(roleAsliEdit.value).toLowerCase() === 'superadmin') {
    errorModal.value = 'Akun Superadmin tidak dapat dihapus oleh Admin Karyawan!'
    return
  }

  if (adalahAdminTerakhirRoleIni.value) {
    errorModal.value = `Tidak dapat menghapus ${form.nama} karena merupakan satu-satunya akun ${labelRoleTampil(roleAsliEdit.value)} yang aktif.`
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

  modalHapusTerbuka.value = true
}

// 18. Menjalankan penghapusan karyawan setelah dikonfirmasi melalui DsModal
function eksekusiHapusKaryawan() {
  const hasilHapus = hapusKaryawanByKode(kodeAsliEdit.value)
  if (!hasilHapus.sukses) {
    errorModal.value = hasilHapus.pesan
    modalHapusTerbuka.value = false
    return
  }

  modalHapusTerbuka.value = false
  jalankanFilter(true)
  modalTerbuka.value = false
}
</script>

<style scoped>
.cell-user { display: flex; align-items: center; gap: 12px; }
.cell-avatar { width: 36px; height: 36px; border-radius: 8px; background-color: #eff6ff; color: #2563eb; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.action-group {
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.action-link--secondary {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #475569;
}

.action-link--secondary:hover {
  color: #2563eb;
}

.pinjam-aktif-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background-color: #fef3c7;
  color: #b45309;
  font-size: 0.7rem;
  font-weight: 700;
}

.status-pill--purple {
  background-color: #f3e8ff;
  color: #7e22ce;
}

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

.delete-lock-hint {
  margin: 10px 0 0 0;
  font-size: 0.76rem;
  color: #991b1b;
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 6px;
  padding: 7px 10px;
  line-height: 1.4;
}

.hapus-confirm-box {
  padding: 12px 14px;
  margin-bottom: 16px;
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
}

.hapus-confirm-text {
  margin: 0;
  font-size: 0.86rem;
  color: #991b1b;
  line-height: 1.5;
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