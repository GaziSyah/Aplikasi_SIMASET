import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import DashboardView from '../views/DashboardView.vue'
import DaftarAsetView from '../views/DaftarAsetView.vue'
import DetailAsetView from '../views/DetailAsetView.vue'
import FormAsetView from '../views/FormAsetView.vue'
import RiwayatPeminjamanView from '../views/RiwayatPeminjamanView.vue'
import DataKaryawanView from '../views/DataKaryawanView.vue'
import ProfilKaryawanView from '../views/ProfilKaryawanView.vue'

// Daftar seluruh role aktif untuk halaman yang boleh diakses bersama
const SEMUA_ROLE = ['superadmin', 'admin_aset', 'admin_pinjam', 'admin_karyawan', 'admin', 'staff']

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { bebasAkses: true }
  },
  {
    path: '/',
    name: 'dashboard',
    component: DashboardView,
    meta: { roles: SEMUA_ROLE }
  },
  {
    path: '/aset',
    name: 'daftar-aset',
    component: DaftarAsetView,
    meta: { roles: SEMUA_ROLE }
  },
  {
    // Khusus Superadmin & Admin 1 (admin_aset) yang mengelola master aset
    path: '/aset/tambah',
    name: 'tambah-aset',
    component: FormAsetView,
    meta: { roles: ['superadmin', 'admin_aset', 'admin'] }
  },
  {
    // Khusus Superadmin & Admin 1 (admin_aset) yang mengelola master aset
    path: '/aset/:id/edit',
    name: 'edit-aset',
    component: FormAsetView,
    meta: { roles: ['superadmin', 'admin_aset', 'admin'] }
  },
  {
    path: '/aset/:id',
    name: 'detail-aset',
    component: DetailAsetView,
    meta: { roles: SEMUA_ROLE }
  },
  {
    // Riwayat peminjaman diakses Superadmin, Admin 2 (kelola), Admin 1 (read-only audit aset), dan Staff
    path: '/riwayat',
    name: 'riwayat',
    component: RiwayatPeminjamanView,
    meta: { roles: ['superadmin', 'admin_aset', 'admin_pinjam', 'admin', 'staff'] }
  },
  {
    // Halaman profil & histori barang yang dipinjam oleh akun yang sedang login (semua role)
    path: '/profil',
    name: 'profil-saya',
    component: ProfilKaryawanView,
    meta: { roles: SEMUA_ROLE }
  },
  {
    // Halaman detail profil & histori peminjaman karyawan tertentu (Superadmin, Admin 2, Admin 3)
    path: '/karyawan/:kode',
    name: 'profil-karyawan',
    component: ProfilKaryawanView,
    meta: { roles: ['superadmin', 'admin_pinjam', 'admin_karyawan', 'admin', 'staff'] }
  },
  {
    // Khusus Superadmin & Admin 3 (admin_karyawan) untuk mengelola data karyawan
    path: '/karyawan',
    name: 'karyawan',
    component: DataKaryawanView,
    meta: { roles: ['superadmin', 'admin_karyawan'] }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    return { top: 0, left: 0 }
  }
})

// Navigation guard: cek sesi login di sessionStorage dan kecocokan role pada meta.roles
router.beforeEach((to, from, next) => {
  if (localStorage.getItem('simaset_user')) {
    localStorage.removeItem('simaset_user')
  }

  const rawUser = sessionStorage.getItem('simaset_user')
  const user = rawUser ? JSON.parse(rawUser) : null

  if (!to.meta.bebasAkses && !user) {
    return next('/login')
  }

  if (to.path === '/login' && user) {
    return next('/')
  }

  const roleAktif = user ? String(user.role || '').toLowerCase() : ''

  if (to.meta.roles && user && !to.meta.roles.includes(roleAktif)) {
    return next('/')
  }

  // Batasi Staff & Admin Aset agar tidak membuka detail profil karyawan lain lewat URL langsung
  if (to.name === 'profil-karyawan' && ['staff', 'admin_aset'].includes(roleAktif)) {
    const kodeParam = String(to.params.kode || '').trim().toUpperCase()
    const kodeUser = String(user.kode || '').trim().toUpperCase()
    if (kodeParam !== kodeUser) {
      return next('/profil')
    }
  }

  next()
})

export default router