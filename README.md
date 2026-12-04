# SIMASET — Sistem Manajemen Informasi Aset

Aplikasi web manajemen inventaris dan sirkulasi peminjaman aset perusahaan berbasis **Vue 3** dan **Pinia**. Dibangun untuk mempermudah tim IT, Admin, dan karyawan dalam memantau ketersediaan aset, mencatat transaksi peminjaman maupun pengembalian secara _real-time_, mengelola data karyawan, serta melacak riwayat perbaikan (_maintenance_) aset.

---

## Fitur Utama

- **Autentikasi & Hak Akses Berbasis Role (RBAC)**
  - Login menggunakan Email atau Kode Karyawan dilengkapi validasi form dan toggle tampilkan kata sandi.
  - Pembagian 3 tingkatan akses (`Superadmin`, `Admin`, dan `Staff`) yang dilindungi oleh Vue Router Guard.
- **Dashboard Ringkasan Inventaris**
  - Kartu statistik real-time (_Total Aset, Tersedia, Dipinjamkan, Maintenance_).
  - Panel _Komposisi Status Aset_ dengan _progress bar_ persentase dan tabel _Aktivitas Peminjaman Terbaru_.
- **Manajemen Data Aset (CRUD)**
  - Daftar aset dengan pencarian cepat, filter kategori, dan filter status.
  - Satu komponen form dinamis untuk mode **Tambah Aset** (`AST-xxx` otomatis) dan **Edit Aset**.
  - Saran _autocomplete_ lokasi penyimpanan berdasarkan lokasi yang sudah terdaftar.
  - Penguncian status otomatis saat aset sedang dipinjam dan validasi kondisi fisik (_Sangat Baik, Baik, Rusak Ringan, Rusak Berat_).
- **Sirkulasi Peminjaman & Pengembalian Aset**
  - Pencatatan peminjaman dengan _autocomplete_ aset tersedia & nama karyawan (otomatis mengisi divisi).
  - Pengembalian aset dengan pencatatan kondisi fisik akhir dan catatan kelengkapan.
  - Tampilan berdampingan antara **Keperluan Pinjam** dan **Catatan Pengembalian** pada halaman **Detail Aset** maupun **Riwayat Peminjaman**.
- **Pelacakan Otomatis Riwayat Maintenance**
  - Setiap aset yang masuk status **Maintenance** (baik melalui form aset maupun pengembalian kondisi _Rusak Berat_) otomatis mencatat log riwayat berwarna merah pada histori aset dan menutup log tersebut secara otomatis saat aset kembali **Tersedia**.
- **Manajemen Data Karyawan (Khusus Superadmin)**
  - Tambah, ubah, hapus karyawan, filter divisi, serta fitur reset kata sandi default (`123456`).
- **Desain Responsif**
  - Mendukung tampilan layar desktop maupun perangkat mobile (375px–480px) dengan navigasi _drawer_ dan tabel responsif.

---

## Akun Demo (Bawaan Sistem)

| Role           | Email                   | Kode     | Kata Sandi | Hak Akses                                                  |
| :------------- | :---------------------- | :------- | :--------- | :--------------------------------------------------------- |
| **Superadmin** | `superadmin@simaset.id` | `KRY-01` | `123456`   | Akses penuh (Dashboard, Aset, Peminjaman, Data Karyawan)   |
| **Admin**      | `admin@simaset.id`      | `KRY-02` | `123456`   | Kelola Aset & Transaksi Peminjaman/Pengembalian            |
| **Staff**      | `alex@simaset.id`       | `KRY-03` | `123456`   | Hanya lihat (_Read-Only_) Dashboard, Daftar Aset & Riwayat |

---

## Teknologi yang Digunakan

- **Framework:** Vue 3 (Composition API)
- **State Management:** Pinia
- **Routing:** Vue Router 4
- **Build Tool:** Vite
- **Penyimpanan Data:** `localStorage` & `sessionStorage` (Client-Side Persistence)
- **Styling:** Custom CSS & Design System Components (`DsButton`, `DsInput`, `DsSelect`, `DsCard`, `DsModal`, `DsStatCard`, `DsPagination`)

---

## Struktur Proyek

```text
src/
├── components/
│   └── Ds/                  # Komponen Design System reusable (Button, Input, Modal, dll.)
├── composables/
│   ├── useFormat.js         # Helper format tanggal Indonesia & badge warna status
│   └── useKaryawan.js       # Logika CRUD & penyimpanan data karyawan
├── layouts/
│   └── AppLayout.vue        # Kerangka utama aplikasi (Sidebar, Topbar, Drawer Mobile)
├── router/
│   └── index.js             # Konfigurasi rute & Navigation Guard berdasarkan role
├── stores/
│   ├── asetStore.js         # State & logika inventaris aset
│   └── peminjamanStore.js   # State & logika transaksi peminjaman/pengembalian
└── views/
    ├── LoginView.vue        # Halaman login
    ├── DashboardView.vue    # Halaman ringkasan statistik & aktivitas terbaru
    ├── DaftarAsetView.vue   # Halaman daftar & filter aset
    ├── FormAsetView.vue     # Halaman form tambah & edit aset
    ├── DetailAsetView.vue   # Halaman detail spesifikasi & riwayat per aset
    ├── RiwayatPeminjamanView.vue # Halaman seluruh riwayat transaksi
    └── DataKaryawanView.vue # Halaman kelola akun karyawan (Superadmin)
```
