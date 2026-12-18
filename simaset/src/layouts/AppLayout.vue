<template>
  <div class="app-layout">
    <!-- Backdrop Gelap Khusus Mode HP Saat Drawer Sidebar Terbuka -->
    <div
      v-if="sidebarTerbuka"
      class="sidebar-backdrop"
      @click="sidebarTerbuka = false"
    ></div>

    <!-- Sidebar Kiri (Sticky di Desktop, Slide-In Drawer di HP) -->
    <aside :class="['sidebar', { 'sidebar--open': sidebarTerbuka }]">
      <div class="sidebar-brand">
        <div class="brand-logo">S</div>
        <div class="brand-text">
          <h2 class="brand-title">SIMASET</h2>
          <span class="brand-subtitle">Sistem Manajemen Informasi Aset</span>
        </div>
        <!-- Tombol Tutup Sidebar Khusus Layar HP -->
        <button
          type="button"
          class="sidebar-close-btn"
          aria-label="Tutup menu"
          @click="sidebarTerbuka = false"
        >
          ✕
        </button>
      </div>

      <div class="menu-label">MENU UTAMA</div>
      <nav class="sidebar-nav">
        <router-link
          to="/"
          class="nav-item"
          exact-active-class="active"
          @click="sidebarTerbuka = false"
        >
          {{ isAdminPeminjaman ? 'Modul Peminjaman' : 'Dashboard' }}
        </router-link>
        <router-link
          to="/aset"
          class="nav-item nav-item--with-badge"
          :class="{ active: route.path.startsWith('/aset') }"
          @click="sidebarTerbuka = false"
        >
          <span>Daftar Aset</span>
          <span
            v-if="tampilNotifKondisiAset && asetStore.totalNotifKondisi > 0"
            :class="[
              'sidebar-notif-badge',
              asetStore.asetMaintenance.length > 0
                ? 'sidebar-notif-badge--danger'
                : 'sidebar-notif-badge--warning'
            ]"
            :title="`${asetStore.totalNotifKondisi} aset perlu perhatian`"
          >
            {{ asetStore.totalNotifKondisi }}
          </span>
        </router-link>
        <!-- Riwayat Peminjaman tampil untuk semua kecuali Admin 3 (admin_karyawan); Admin 1 bersifat read-only -->
        <router-link
          v-if="userLogin.role !== 'admin_karyawan'"
          to="/riwayat"
          class="nav-item nav-item--with-badge"
          active-class="active"
          @click="sidebarTerbuka = false"
        >
          <span>Riwayat Peminjaman</span>
          <span
            v-if="
              (isAdminPeminjaman || userLogin.role === 'superadmin') &&
              peminjamanTerlambat.length > 0
            "
            class="sidebar-notif-badge sidebar-notif-badge--danger"
            :title="`${peminjamanTerlambat.length} peminjaman melewati estimasi kembali`"
          >
            {{ peminjamanTerlambat.length }}
          </span>
        </router-link>
        <!-- Menu Data Karyawan khusus untuk Superadmin & Admin 3 (admin_karyawan) -->
        <router-link
          v-if="bisaKelolaKaryawan"
          to="/karyawan"
          class="nav-item"
          :class="{ active: route.path.startsWith('/karyawan') }"
          @click="sidebarTerbuka = false"
        >
          Data Karyawan
        </router-link>
        <!-- Menu Profil & Histori Saya tampil untuk semua role karena setiap user juga bisa meminjam aset -->
        <router-link
          to="/profil"
          class="nav-item"
          active-class="active"
          @click="sidebarTerbuka = false"
        >
          Profil &amp; Histori Saya
        </router-link>
      </nav>

      <!-- Profil User & Tombol Logout di Bawah Sidebar -->
      <div class="sidebar-footer">
        <div class="user-card">
          <div class="user-avatar">{{ inisialUser }}</div>
          <div class="user-info">
            <div class="user-name">{{ userLogin.nama }}</div>
            <div class="user-email">{{ userLogin.email }}</div>
          </div>
          <DsButton variant="danger" size="small" @click="handleLogout">
            Keluar
          </DsButton>
        </div>
      </div>
    </aside>

    <!-- Area Kanan: Topbar + Konten Halaman -->
    <div class="main-wrapper">
      <header class="topbar">
        <div class="topbar-left-group">
          <!-- Tombol Garis Tiga (Hamburger) Khusus Layar HP -->
          <button
            type="button"
            class="hamburger-btn"
            aria-label="Buka menu navigasi"
            @click="sidebarTerbuka = true"
          >
            ☰
          </button>

          <div class="topbar-left">
            <span class="breadcrumb">SIMASET / {{ breadcrumbHalaman }}</span>
            <h1 class="page-title topbar-heading">{{ namaHalaman }}</h1>
          </div>
        </div>

        <div class="topbar-right">
          <!-- Lonceng Notifikasi Dinamis Sesuai Role -->
          <div ref="notifWrapperRef" class="notif-wrapper">
            <button
              type="button"
              class="notif-bell-btn"
              :title="tooltipNotifTopbar"
              aria-label="Notifikasi"
              @click.stop="toggleDropdownNotif"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              <span
                v-if="totalNotifTopbar > 0"
                :class="[
                  'notif-badge-count',
                  adaNotifBahayaTopbar
                    ? 'notif-badge-count--danger'
                    : 'notif-badge-count--warning'
                ]"
              >
                {{ totalNotifTopbar }}
              </span>
            </button>

            <!-- Dropdown Daftar Notifikasi -->
            <div v-if="dropdownNotifTerbuka" class="notif-dropdown" @click.stop>
              <div class="notif-dropdown-header">
                <span class="notif-dropdown-title">{{ judulDropdownNotif }}</span>
                <span class="notif-dropdown-sub">
                  {{ totalNotifTopbar }} perlu perhatian
                </span>
              </div>

              <div v-if="totalNotifTopbar === 0" class="notif-empty">
                {{ pesanKosongNotif }}
              </div>

              <div v-else class="notif-list">
                <!-- Item 1: Peminjaman Melewati Estimasi Kembali (Untuk Admin 2, Superadmin, & Staff terkait) -->
                <button
                  v-for="pinjam in notifTerlambatTampil"
                  :key="`late-${pinjam.id}`"
                  type="button"
                  class="notif-item"
                  @click="bukaAsetBermasalah(pinjam.kodeAset)"
                >
                  <div class="notif-item-top">
                    <span class="notif-item-code">{{ pinjam.kodeAset }}</span>
                    <span class="notif-item-pill notif-item-pill--danger">
                      • Melewati Estimasi
                    </span>
                  </div>
                  <div class="notif-item-name">{{ pinjam.namaAset }}</div>
                  <div class="notif-item-meta">
                    Peminjam: {{ pinjam.namaPeminjam }} &bull; Batas: {{ formatTanggal(pinjam.estimasiKembali) }}
                  </div>
                </button>

                <!-- Item 2: Kondisi Aset Rusak / Maintenance (Khusus Superadmin & Admin Aset) -->
                <button
                  v-for="item in notifKondisiTampil"
                  :key="`cond-${item.id}`"
                  type="button"
                  class="notif-item"
                  @click="bukaAsetBermasalah(item.id)"
                >
                  <div class="notif-item-top">
                    <span class="notif-item-code">{{ item.id }}</span>
                    <span
                      :class="[
                        'notif-item-pill',
                        item.levelNotif === 'danger'
                          ? 'notif-item-pill--danger'
                          : 'notif-item-pill--warning'
                      ]"
                    >
                      • {{ item.labelNotif }}
                    </span>
                  </div>
                  <div class="notif-item-name">{{ item.nama }}</div>
                  <div class="notif-item-meta">
                    {{ item.lokasi }}{{ item.keterangan ? ` • ${item.keterangan}` : '' }}
                  </div>
                </button>
              </div>

              <div v-if="totalNotifTopbar > 0" class="notif-dropdown-footer">
                <button
                  type="button"
                  class="notif-footer-link"
                  @click="lihatSemuaNotif"
                >
                  {{ labelFooterNotif }}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="topbar-profile"
            title="Lihat profil dan histori peminjaman saya"
            @click="router.push('/profil')"
          >
            <div class="profile-avatar">{{ inisialUser }}</div>
            <div class="profile-info">
              <span class="font-semibold" style="font-size:0.85rem; color:#0f172a;">
                {{ userLogin.nama }}
              </span>
              <span style="font-size:0.72rem; color:#64748b;">
                {{ userLogin.jabatan }}
              </span>
            </div>
          </button>
        </div>
      </header>

      <main class="content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAsetStore } from '../stores/asetStore'
import { usePeminjamanStore, ambilTanggalHariIniLokal } from '../stores/peminjamanStore'
import { useAuth } from '../composables/useAuth'
import { useFormat } from '../composables/useFormat'
import DsButton from '../components/Ds/DsButton.vue'

// 1. Inisialisasi route aktif, router, store aset & peminjaman, composable auth, dan state drawer/dropdown
const route = useRoute()
const router = useRouter()
const asetStore = useAsetStore()
const peminjamanStore = usePeminjamanStore()
const { bisaKelolaKaryawan } = useAuth()
const { formatTanggal } = useFormat()
const sidebarTerbuka = ref(false)
const dropdownNotifTerbuka = ref(false)
const notifWrapperRef = ref(null)
const versiUser = ref(0)

// 2. Listener pembaruan profil user & klik di luar dropdown notifikasi
function segarkanDataUser() {
  versiUser.value++
}

function handleKlikLuarNotif(event) {
  if (!dropdownNotifTerbuka.value) return
  if (notifWrapperRef.value && !notifWrapperRef.value.contains(event.target)) {
    dropdownNotifTerbuka.value = false
  }
}

onMounted(() => {
  asetStore.muatAset()
  peminjamanStore.muatPeminjaman()
  window.addEventListener('simaset-user-updated', segarkanDataUser)
  document.addEventListener('click', handleKlikLuarNotif)
})

onUnmounted(() => {
  window.removeEventListener('simaset-user-updated', segarkanDataUser)
  document.removeEventListener('click', handleKlikLuarNotif)
})

watch(
  () => route.path,
  () => {
    sidebarTerbuka.value = false
    dropdownNotifTerbuka.value = false
  }
)

// 3. Ambil data akun yang sedang login dari sessionStorage secara reaktif
const userLogin = computed(() => {
  void versiUser.value
  const data = sessionStorage.getItem('simaset_user')
  return data
    ? JSON.parse(data)
    : {
        nama: 'Tamu',
        email: '-',
        role: 'staff',
        jabatan: 'Staff'
      }
})

const isAdminPeminjaman = computed(() => userLogin.value.role === 'admin_pinjam')
const tampilNotifKondisiAset = computed(() =>
  ['superadmin', 'admin_aset'].includes(userLogin.value.role)
)

const inisialUser = computed(() => {
  return userLogin.value.nama ? userLogin.value.nama.charAt(0).toUpperCase() : 'U'
})

// 4. Filter notifikasi keterlambatan & kondisi aset sesuai role yang sedang login
const peminjamanTerlambat = computed(() => {
  const hariIni = ambilTanggalHariIniLokal()
  return peminjamanStore.daftarPeminjaman.filter(
    (item) =>
      item.status === 'Dipinjamkan' &&
      item.estimasiKembali &&
      item.estimasiKembali !== '-' &&
      item.estimasiKembali < hariIni
  )
})

const notifTerlambatTampil = computed(() => {
  const role = userLogin.value.role
  if (role === 'admin_pinjam' || role === 'superadmin') {
    return peminjamanTerlambat.value
  }
  if (role === 'staff') {
    const namaUser = String(userLogin.value.nama || '').trim().toLowerCase()
    const kodeUser = String(userLogin.value.kode || '').trim().toLowerCase()
    return peminjamanTerlambat.value.filter((item) => {
      const namaPeminjam = String(item.namaPeminjam || '').trim().toLowerCase()
      const kodePeminjam = String(item.kodePeminjam || '').trim().toLowerCase()
      return (kodeUser && kodePeminjam === kodeUser) || (namaUser && namaPeminjam === namaUser)
    })
  }
  return []
})

const notifKondisiTampil = computed(() => {
  if (tampilNotifKondisiAset.value) {
    return asetStore.asetBermasalah
  }
  return []
})

const totalNotifTopbar = computed(
  () => notifTerlambatTampil.value.length + notifKondisiTampil.value.length
)

const adaNotifBahayaTopbar = computed(
  () =>
    notifTerlambatTampil.value.length > 0 ||
    notifKondisiTampil.value.some((item) => item.levelNotif === 'danger')
)

// 5. Label judul dropdown, pesan kosong, dan navigasi aksi notifikasi
const judulDropdownNotif = computed(() => {
  if (isAdminPeminjaman.value) return 'Notifikasi Batas Peminjaman'
  if (userLogin.value.role === 'staff') return 'Notifikasi Peminjaman Saya'
  if (userLogin.value.role === 'admin_karyawan') return 'Notifikasi Kepegawaian'
  if (userLogin.value.role === 'superadmin') return 'Notifikasi Sistem & Aset'
  return 'Notifikasi Kondisi Aset'
})

const pesanKosongNotif = computed(() => {
  if (isAdminPeminjaman.value) {
    return 'Tidak ada peminjaman yang melewati batas estimasi kembali.'
  }
  if (userLogin.value.role === 'staff') {
    return 'Tidak ada peminjaman Anda yang melewati batas waktu.'
  }
  if (userLogin.value.role === 'admin_karyawan') {
    return 'Tidak ada notifikasi baru saat ini.'
  }
  return 'Semua aset dalam kondisi baik dan siap digunakan.'
})

const tooltipNotifTopbar = computed(() => {
  if (totalNotifTopbar.value === 0) return pesanKosongNotif.value
  return `${totalNotifTopbar.value} notifikasi perlu perhatian`
})

const labelFooterNotif = computed(() => {
  if (isAdminPeminjaman.value || userLogin.value.role === 'staff') {
    return 'Lihat Semua di Riwayat Peminjaman ->'
  }
  return 'Lihat di Daftar Aset ->'
})

function toggleDropdownNotif() {
  dropdownNotifTerbuka.value = !dropdownNotifTerbuka.value
}

function bukaAsetBermasalah(idAset) {
  dropdownNotifTerbuka.value = false
  router.push(`/aset/${idAset}`)
}

function lihatSemuaNotif() {
  dropdownNotifTerbuka.value = false
  if (isAdminPeminjaman.value) {
    router.push('/riwayat')
    return
  }
  if (userLogin.value.role === 'staff') {
    router.push('/profil')
    return
  }
  if (notifKondisiTampil.value.length > 0) {
    const statusFilter =
      asetStore.asetMaintenance.length > 0 ? 'Perbaikan' : 'Rusak Ringan'
    router.push({
      path: '/aset',
      query: { status: statusFilter }
    })
  } else {
    router.push('/riwayat')
  }
}

// 6. Pemetaan judul halaman, breadcrumb Topbar, dan logout
const namaHalaman = computed(() => {
  const mapJudul = {
    dashboard: isAdminPeminjaman.value ? 'Modul Peminjaman' : 'Dashboard',
    'daftar-aset': 'Daftar Aset',
    'detail-aset': 'Detail Aset',
    'tambah-aset': 'Tambah Aset',
    'edit-aset': 'Edit Aset',
    riwayat: 'Riwayat Peminjaman',
    karyawan: 'Data Karyawan',
    'profil-saya': 'Profil & Histori Saya',
    'profil-karyawan': 'Detail Profil Karyawan'
  }
  return mapJudul[route.name] || 'Portal Utama'
})

const breadcrumbHalaman = computed(() => {
  const mapBreadcrumb = {
    dashboard: isAdminPeminjaman.value ? 'Modul Peminjaman' : 'Dashboard',
    'daftar-aset': 'Daftar Aset',
    'detail-aset': 'Daftar Aset / Detail Aset',
    'tambah-aset': 'Daftar Aset / Tambah Aset',
    'edit-aset': 'Daftar Aset / Edit Aset',
    riwayat: 'Riwayat Peminjaman',
    karyawan: 'Data Karyawan',
    'profil-saya': 'Profil & Histori Saya',
    'profil-karyawan': bisaKelolaKaryawan.value
      ? 'Data Karyawan / Profil Karyawan'
      : 'Profil Karyawan'
  }
  return mapBreadcrumb[route.name] || namaHalaman.value
})

function handleLogout() {
  sidebarTerbuka.value = false
  dropdownNotifTerbuka.value = false
  sessionStorage.removeItem('simaset_user')
  router.push('/login')
}
</script>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  background-color: #f8fafc;
  color: #0f172a;
  text-align: left;
}

.sidebar-backdrop {
  display: none;
}

/* Sidebar */
.sidebar {
  width: 250px;
  height: 100vh;
  position: sticky;
  top: 0;
  background-color: #0f172a;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  padding: 20px 16px;
  flex-shrink: 0;
  box-sizing: border-box;
  overflow-y: auto;
  z-index: 50;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 20px;
  border-bottom: 1px solid #1e293b;
}

.brand-logo {
  width: 36px;
  height: 36px;
  background-color: #2563eb;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 1.1rem;
  color: #ffffff;
  flex-shrink: 0;
}

.brand-text {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.brand-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: #ffffff;
}

.brand-subtitle {
  font-size: 0.72rem;
  color: #94a3b8;
}

.sidebar-close-btn {
  display: none;
  background: none;
  border: 1px solid #334155;
  color: #cbd5e1;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  font-size: 0.9rem;
  cursor: pointer;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.menu-label {
  font-size: 0.7rem;
  font-weight: 700;
  color: #64748b;
  letter-spacing: 0.8px;
  margin: 20px 0 8px 12px;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}

.nav-item {
  display: block;
  padding: 10px 14px;
  border-radius: 8px;
  color: #cbd5e1;
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 500;
  transition: all 0.2s ease;
}

.nav-item--with-badge {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sidebar-notif-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
  line-height: 1;
}

.sidebar-notif-badge--danger {
  background-color: #dc2626;
  color: #ffffff;
}

.sidebar-notif-badge--warning {
  background-color: #f59e0b;
  color: #0f172a;
}

.nav-item:hover {
  background-color: #1e293b;
  color: #ffffff;
}

.nav-item.active {
  background-color: #1e3a8a;
  color: #ffffff;
  font-weight: 600;
}

.sidebar-footer {
  padding-top: 16px;
  border-top: 1px solid #1e293b;
}

.user-card {
  display: flex;
  align-items: center;
  gap: 10px;
  background-color: #1e293b;
  padding: 10px;
  border-radius: 8px;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #2563eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.85rem;
  color: #ffffff;
  flex-shrink: 0;
}

.user-info {
  flex: 1;
  overflow: hidden;
}

.user-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-email {
  font-size: 0.72rem;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Main Area */
.main-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.topbar {
  min-height: 68px;
  background-color: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  padding: 10px 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  box-sizing: border-box;
  position: sticky;
  top: 0;
  z-index: 30;
}

.topbar-left-group {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.hamburger-btn {
  display: none;
  background-color: #f1f5f9;
  border: 1px solid #e2e8f0;
  color: #0f172a;
  width: 38px;
  height: 38px;
  border-radius: 8px;
  font-size: 1.15rem;
  font-weight: 700;
  cursor: pointer;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.hamburger-btn:hover {
  background-color: #e2e8f0;
}

.topbar-left {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.breadcrumb {
  font-size: 0.72rem;
  color: #64748b;
  font-weight: 600;
  letter-spacing: 0.4px;
}

.topbar-heading {
  font-size: 1.15rem;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 14px;
}

/* Lonceng & Dropdown Notifikasi */
.notif-wrapper {
  position: relative;
}

.notif-bell-btn {
  position: relative;
  width: 38px;
  height: 38px;
  border-radius: 8px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #334155;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
}

.notif-bell-btn:hover {
  background-color: #f1f5f9;
  color: #0f172a;
}

.notif-badge-count {
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #ffffff;
  line-height: 1;
}

.notif-badge-count--danger {
  background-color: #dc2626;
  color: #ffffff;
}

.notif-badge-count--warning {
  background-color: #f59e0b;
  color: #0f172a;
}

.notif-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 320px;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
  z-index: 60;
  overflow: hidden;
}

.notif-dropdown-header {
  padding: 12px 14px;
  background-color: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.notif-dropdown-title {
  font-size: 0.83rem;
  font-weight: 700;
  color: #0f172a;
}

.notif-dropdown-sub {
  font-size: 0.72rem;
  font-weight: 600;
  color: #64748b;
}

.notif-empty {
  padding: 20px 14px;
  text-align: center;
  font-size: 0.8rem;
  color: #64748b;
}

.notif-list {
  max-height: 260px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.notif-item {
  width: 100%;
  text-align: left;
  background: #ffffff;
  border: none;
  border-bottom: 1px solid #f1f5f9;
  padding: 10px 14px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition: background-color 0.15s ease;
}

.notif-item:hover {
  background-color: #f8fafc;
}

.notif-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.notif-item-code {
  font-size: 0.74rem;
  font-weight: 700;
  color: #2563eb;
}

.notif-item-pill {
  font-size: 0.68rem;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
}

.notif-item-pill--danger {
  background-color: #fef2f2;
  color: #dc2626;
}

.notif-item-pill--warning {
  background-color: #fffbeb;
  color: #d97706;
}

.notif-item-name {
  font-size: 0.83rem;
  font-weight: 600;
  color: #0f172a;
}

.notif-item-meta {
  font-size: 0.73rem;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.notif-dropdown-footer {
  padding: 9px 14px;
  background-color: #f8fafc;
  border-top: 1px solid #e2e8f0;
  text-align: center;
}

.notif-footer-link {
  background: none;
  border: none;
  color: #2563eb;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.notif-footer-link:hover {
  text-decoration: underline;
}

.topbar-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  padding: 4px 8px;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.topbar-profile:hover {
  background-color: #f8fafc;
  border-color: #e2e8f0;
}

.profile-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background-color: #334155;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.85rem;
  flex-shrink: 0;
}

.profile-info {
  display: flex;
  flex-direction: column;
}

.content {
  padding: 24px 28px;
  flex: 1;
  color: #0f172a;
}

/* Responsif untuk layar HP (~375px - 768px): Sidebar Drawer + Tombol Garis Tiga */
@media (max-width: 768px) {
  .sidebar-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background-color: rgba(15, 23, 42, 0.45);
    z-index: 40;
  }

  .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: 260px;
    height: 100vh;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.25);
  }

  .sidebar.sidebar--open {
    transform: translateX(0);
  }

  .sidebar-close-btn {
    display: inline-flex;
  }

  .hamburger-btn {
    display: inline-flex;
  }

  .topbar {
    padding: 10px 16px;
  }

  .topbar-heading {
    font-size: 1rem;
  }

  .notif-dropdown {
    width: 280px;
    right: -42px;
  }

  .profile-info {
    display: none;
  }

  .content {
    padding: 16px;
  }
}
</style>