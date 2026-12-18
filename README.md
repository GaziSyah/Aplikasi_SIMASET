# SIMASET (Sistem Manajemen Informasi Aset)

**SIMASET** adalah aplikasi web berbasis **Vue 3** dan **Vite** untuk mengelola inventaris aset kantor, transaksi peminjaman dan pengembalian oleh karyawan, pemantauan kuota pinjam, serta alur perbaikan (*maintenance*) aset dalam satu antarmuka yang responsif untuk desktop maupun perangkat mobile.

---

## Fitur Utama

### 1. Manajemen Role & Hak Akses
Aplikasi mendukung pemisahan tampilan dan akses aksi berdasarkan peran pengguna:
- **Admin Aset (`admin_aset`):** Mengelola data aset (tambah/edit), mencatat proses perbaikan (*maintenance*), dan memperbarui kondisi fisik aset setelah perbaikan selesai.
- **Admin Peminjaman (`admin_pinjam`):** Mengelola layanan peminjaman terpadu, mencatat transaksi pinjam baru, memproses pengembalian aset, dan memantau keterlambatan.
- **Superadmin:** Memiliki akses penuh ke seluruh modul manajemen aset, peminjaman, dan karyawan.

### 2. Modul Peminjaman Terpadu (`ModulPeminjamanAdmin.vue`)
- **Statistik Operasional Real-Time:** Menampilkan jumlah aset yang sedang dipinjam, siap dipinjam, melewati estimasi kembali, dan selesai dikembalikan.
- **Peringatan Keterlambatan:** Banner otomatis saat ada peminjaman yang melewati tanggal estimasi kembali, dengan tautan cepat ke halaman detail aset terkait.
- **Validasi Kuota Karyawan:** Membatasi maksimal **2 aset aktif per karyawan** lengkap dengan indikator status kuota (`ok`, `warn`, `full`) langsung di dalam dropdown pencarian.
- **Filter Pencarian Dua Arah (`DsCombobox`):** Pilihan aset, karyawan, dan divisi menggunakan komponen *strict autocomplete* agar data transaksi tetap konsisten dan akurat.
- **Pencatatan Tanggal Aman:** Menggunakan kalender bawaan browser (`type="date"`). Kolom **Tanggal Pinjam** otomatis terkunci (`disabled`) di tanggal hari ini, sementara **Estimasi Kembali** dapat dipilih dengan batas minimal sesuai tanggal pinjam.

### 3. Detail Aset & Alur Perbaikan (`DetailAsetView.vue`)
- **Informasi & Spesifikasi Lengkap:** Kode aset, nomor seri, kategori, lokasi penyimpanan, tanggal pembelian, kondisi fisik, dan catatan spesifik.
- **Riwayat Peminjaman & Maintenance:** Tabel riwayat terpadu yang membedakan catatan keperluan pinjam, hasil pengembalian, serta log perbaikan ringan/berat dengan penanda warna status.
- **Alur Pengembalian Otomatis:** Jika aset dikembalikan dengan kondisi **Rusak Berat**, status aset otomatis berubah menjadi **Perbaikan (Maintenance)** dan dikunci agar tidak dapat dipinjamkan kembali.
- **Form Perbaikan Teknisi:** Pencatatan tanggal mulai perbaikan (terkunci `disabled`), estimasi selesai perbaikan, tindakan teknisi, hingga penyelesaian perbaikan dengan pembaruan kondisi fisik.

### 4. Komponen Design System (`src/components/Ds/`)
Antarmuka dibangun menggunakan komponen reusable yang konsisten:
- `DsButton`, `DsCard`, `DsStatCard`, `DsModal`, `DsSelect`
- `DsInput`: Mendukung berbagai tipe input termasuk `date` dengan `color-scheme: light` agar ikon kalender bawaan browser tetap jelas di mode gelap dan disembunyikan otomatis saat input `disabled`.
- `DsCombobox`: Komponen dropdown *autocomplete* dengan state modul bersama agar hanya **1 dropdown** yang aktif dalam satu waktu, dilengkapi penanganan *click outside*.

### 5. Desain Responsif
Tata letak kartu statistik, tabel data, daftar aset siap pinjam, dan modal form menyesuaikan ukuran layar desktop maupun smartphone.

---

## Teknologi yang Digunakan

- **Frontend:** Vue 3 (Composition API `<script setup>`)
- **Build Tool:** Vite
- **Routing:** Vue Router
- **State Management:** Pinia
- **Styling:** CSS Scoped (Responsive Flexbox & Grid)
- **Penyimpanan Data:** `localStorage` (state lokal pada browser)

---

## Struktur Direktori Utama

```text
src/
├── components/
│   ├── Ds/
│   │   ├── DsButton.vue
│   │   ├── DsCard.vue
│   │   ├── DsComboBox.vue
│   │   ├── DsInput.vue
│   │   ├── DsModal.vue
│   │   ├── DsSelect.vue
│   │   └── DsStatCard.vue
│   └── ModulPeminjamanAdmin.vue
├── composables/
│   ├── useAuth.js
│   ├── useFormat.js
│   └── useKaryawan.js
├── stores/
│   ├── asetStore.js
│   └── peminjamanStore.js
└── views/
    └── DetailAsetView.vue
```

---

## Cara Menjalankan di Lokal

Pastikan **Node.js** sudah terinstal di komputer Anda, lalu jalankan perintah berikut:

1. **Clone repositori**
   ```bash
   git clone <URL_REPOSITORY_GITHUB_ANDA>
   cd simaset
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Jalankan server development**
   ```bash
   npm run dev
   ```

4. **Build untuk produksi**
   ```bash
   npm run build
   ```

---

## Rencana Pengembangan Selanjutnya (Roadmap)

- [ ] **Fitur QR Code:** Pemindaian QR code untuk identifikasi cepat data aset dan karyawan dari sisi frontend.
- [ ] **Integrasi Backend & Database:** Migrasi penyimpanan data dari `localStorage` ke database nyata beserta sistem autentikasi berbasis API.
- [ ] **Pembersihan Kode Legacy:** Menghapus sisa utilitas kalender manual yang sudah digantikan oleh kalender bawaan browser.

---

## Lisensi

Proyek ini dapat digunakan dan dikembangkan lebih lanjut sesuai kebutuhan internal atau pembelajaran.
