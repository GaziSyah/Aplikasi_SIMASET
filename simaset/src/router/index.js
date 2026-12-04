import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import DashboardView from '../views/DashboardView.vue'
import DaftarAsetView from '../views/DaftarAsetView.vue'
import DetailAsetView from '../views/DetailAsetView.vue'
import FormAsetView from '../views/FormAsetView.vue'
import RiwayatPeminjamanView from '../views/RiwayatPeminjamanView.vue'
import DataKaryawanView from '../views/DataKaryawanView.vue'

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
    meta: { roles: ['superadmin', 'admin', 'staff'] }
  },
  {
    path: '/aset',
    name: 'daftar-aset',
    component: DaftarAsetView,
    meta: { roles: ['superadmin', 'admin', 'staff'] }
  },
  {
    path: '/aset/tambah',
    name: 'tambah-aset',
    component: FormAsetView,
    meta: { roles: ['superadmin', 'admin'] }
  },
  {
    path: '/aset/:id/edit',
    name: 'edit-aset',
    component: FormAsetView,
    meta: { roles: ['superadmin', 'admin'] }
  },
  {
    path: '/aset/:id',
    name: 'detail-aset',
    component: DetailAsetView,
    meta: { roles: ['superadmin', 'admin', 'staff'] }
  },
  {
    path: '/riwayat',
    name: 'riwayat',
    component: RiwayatPeminjamanView,
    meta: { roles: ['superadmin', 'admin', 'staff'] }
  },
  {
    path: '/karyawan',
    name: 'karyawan',
    component: DataKaryawanView,
    meta: { roles: ['superadmin'] }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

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

  if (to.meta.roles && user && !to.meta.roles.includes(user.role)) {
    return next('/')
  }

  next()
})

export default router