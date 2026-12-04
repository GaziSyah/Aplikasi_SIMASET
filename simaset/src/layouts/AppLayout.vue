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
          Dashboard
        </router-link>
        <router-link
          to="/aset"
          class="nav-item"
          :class="{ active: route.path.startsWith('/aset') }"
          @click="sidebarTerbuka = false"
        >
          Daftar Aset
        </router-link>
        <router-link
          to="/riwayat"
          class="nav-item"
          active-class="active"
          @click="sidebarTerbuka = false"
        >
          Riwayat Peminjaman
        </router-link>
        <!-- Menu Data Karyawan khusus untuk Superadmin (RBAC) -->
        <router-link
          v-if="userLogin.role === 'superadmin'"
          to="/karyawan"
          class="nav-item"
          active-class="active"
          @click="sidebarTerbuka = false"
        >
          Data Karyawan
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
          <div class="topbar-profile">
            <div class="profile-avatar">{{ inisialUser }}</div>
            <div class="profile-info">
              <span class="font-semibold" style="font-size:0.85rem; color:#0f172a;">
                {{ userLogin.nama }}
              </span>
              <span style="font-size:0.72rem; color:#64748b;">
                {{ userLogin.jabatan }}
              </span>
            </div>
          </div>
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
import DsButton from '../components/Ds/DsButton.vue'

// Inisialisasi route aktif, router, dan state drawer sidebar HP
const route = useRoute()
const router = useRouter()
const sidebarTerbuka = ref(false)
const versiUser = ref(0)

// Dengarkan event pembaruan profil dari DataKaryawanView agar Topbar & Sidebar langsung ter-update
function segarkanDataUser() {
  versiUser.value++
}

onMounted(() => {
  window.addEventListener('simaset-user-updated', segarkanDataUser)
})

onUnmounted(() => {
  window.removeEventListener('simaset-user-updated', segarkanDataUser)
})

// Otomatis tutup drawer sidebar setiap kali rute halaman berpindah
watch(
  () => route.path,
  () => {
    sidebarTerbuka.value = false
  }
)

// Ambil data akun yang sedang login dari sessionStorage secara reaktif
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

// Ambil huruf depan nama user sebagai inisial lingkaran avatar
const inisialUser = computed(() => {
  return userLogin.value.nama ? userLogin.value.nama.charAt(0).toUpperCase() : 'U'
})

// Petakan nama route aktif menjadi judul utama yang tampil di Topbar
const namaHalaman = computed(() => {
  const mapJudul = {
    dashboard: 'Dashboard',
    'daftar-aset': 'Daftar Aset',
    'detail-aset': 'Detail Aset',
    'tambah-aset': 'Tambah Aset',
    'edit-aset': 'Edit Aset',
    riwayat: 'Riwayat Peminjaman',
    karyawan: 'Data Karyawan'
  }
  return mapJudul[route.name] || 'Portal Utama'
})

// Petakan jalur breadcrumb di atas judul Topbar (khusus sub-halaman aset menampilkan induknya)
const breadcrumbHalaman = computed(() => {
  const mapBreadcrumb = {
    dashboard: 'Dashboard',
    'daftar-aset': 'Daftar Aset',
    'detail-aset': 'Daftar Aset / Detail Aset',
    'tambah-aset': 'Daftar Aset / Tambah Aset',
    'edit-aset': 'Daftar Aset / Edit Aset',
    riwayat: 'Riwayat Peminjaman',
    karyawan: 'Data Karyawan'
  }
  return mapBreadcrumb[route.name] || namaHalaman.value
})

// Hapus sesi user dari sessionStorage dan arahkan kembali ke halaman login
function handleLogout() {
  sidebarTerbuka.value = false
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

.topbar-profile {
  display: flex;
  align-items: center;
  gap: 10px;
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

  .profile-info {
    display: none;
  }

  .content {
    padding: 16px;
  }
}
</style>