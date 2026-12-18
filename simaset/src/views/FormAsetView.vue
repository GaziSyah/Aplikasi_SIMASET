<template>
  <div class="page-section">
    <!-- Link Kembali -->
    <div>
      <button type="button" class="back-link" @click="kembali">
        &larr;
        {{ isEdit ? "Kembali ke Detail Aset" : "Kembali ke Daftar Aset" }}
      </button>
    </div>

    <!-- Kartu Form Tambah / Edit Aset (1 Komponen untuk 2 Mode) -->
    <DsCard variant="elevated" class="form-aset-card">
      <div class="form-aset-head">
        <div>
          <h2 class="form-aset-title">
            {{ isEdit ? "Edit Data Aset" : "Tambah Aset Baru" }}
          </h2>
          <p class="form-aset-subtitle">
            {{
              isEdit
                ? "Perbarui informasi detail inventaris dan status ketersediaan aset"
                : "Lengkapi informasi detail inventaris aset di bawah ini"
            }}
          </p>
        </div>
      </div>

      <!-- State jika ID Edit tidak ditemukan -->
      <div v-if="isEdit && !asetDitemukan" class="loading-state">
        <p class="font-semibold" style="color: #0f172a; margin-bottom: 6px">
          Data aset tidak ditemukan
        </p>
        <p style="margin-bottom: 16px">
          Aset dengan kode "{{ route.params.id }}" tidak tersedia di inventaris.
        </p>
        <DsButton variant="primary" size="medium" @click="router.push('/aset')">
          Kembali ke Daftar Aset
        </DsButton>
      </div>

      <!-- Form Utama -->
      <div v-else class="form-aset-body form-stack">
        <form
          id="form-aset-utama"
          class="form-stack"
          @submit.prevent="simpanForm"
        >
          <div v-if="pesanError" class="alert-error">{{ pesanError }}</div>

          <DsInput
            v-model="form.nama"
            label="Nama Aset"
            placeholder='Contoh: MacBook Pro M3 14"'
          />

          <div class="form-row-2 form-aset-row">
            <div>
              <DsInput
                v-model="form.id"
                label="Kode Aset"
                placeholder="AST-007"
                :disabled="isEdit"
              />
              <p v-if="!isEdit && kodeDuplikatRealTime" class="kode-error-hint">
                Kode aset "{{ form.id.trim().toUpperCase() }}" sudah terdaftar.
                Gunakan kode lain.
              </p>
            </div>

            <!-- Input + Autofill Kategori menggunakan DsCombobox -->
            <DsCombobox
              v-model="form.kategori"
              label="Kategori"
              placeholder="Pilih / ketik kategori . . ."
              aria-label="Tampilkan daftar kategori"
              :items="kategoriTersaring"
              @select="pilihKategori"
            >
              <template #empty>
                Simpan kategori baru:
                <strong>"{{ form.kategori.trim() }}"</strong>
              </template>
            </DsCombobox>
          </div>

          <div class="form-row-2 form-aset-row">
            <div>
              <DsInput
                v-model="form.nomorSeri"
                label="Nomor Seri (Serial Number)"
                placeholder="Contoh: SN-MBP-202607"
              />
              <p v-if="!isEdit && nomorSeriTidakValid" class="kode-error-hint">
                Nomor seri wajib diisi minimal 5 karakter (saat ini
                {{ panjangNomorSeriBersih }}/5).
              </p>
            </div>

            <!-- Input + Autofill Lokasi Penyimpanan menggunakan DsCombobox -->
            <DsCombobox
              v-model="form.lokasi"
              label="Lokasi Penyimpanan"
              placeholder="Pilih / ketik lokasi penyimpanan . . ."
              aria-label="Tampilkan daftar lokasi penyimpanan"
              :items="lokasiTersaring"
              @select="pilihLokasi"
            >
              <template #empty>
                Simpan lokasi baru: <strong>"{{ form.lokasi.trim() }}"</strong>
              </template>
            </DsCombobox>
          </div>

          <div class="form-row-2 form-aset-row">
            <DsInput
              v-model="form.tanggalBeli"
              label="Tanggal Pembelian"
              type="date"
              :max="hariIni"
            />
            <DsSelect
              v-model="form.kondisi"
              label="Kondisi Fisik"
              :options="opsiKondisi"
            />
          </div>

          <!-- Status Ketersediaan Aset (Terkunci otomatis jika aset sedang Dipinjam & selaras dengan Kondisi Fisik) -->
          <div v-if="isEdit">
            <DsSelect
              v-model="form.status"
              label="Status Ketersediaan Aset"
              :options="opsiStatus"
              :disabled="sedangDipinjam"
            />
            <p v-if="sedangDipinjam" class="status-lock-hint">
              Status terkunci karena aset sedang dipinjam. Gunakan tombol
              <strong>Kembalikan Aset</strong> di halaman Detail Aset atau
              Riwayat Peminjaman agar tanggal pengembalian tercatat otomatis.
            </p>
            <p v-else-if="kondisiBaikSangatBaik" class="status-info-hint">
              Kondisi fisik <strong>{{ form.kondisi }}</strong> otomatis
              mengarahkan status ke <strong>Tersedia</strong> (tidak dapat
              berstatus Maintenance).
            </p>
            <p
              v-else-if="form.kondisi === 'Rusak Berat'"
              class="status-lock-hint"
            >
              Kondisi fisik <strong>Rusak Berat</strong> otomatis mengarahkan
              status ke <strong>Maintenance / Dalam Perbaikan</strong>.
            </p>
          </div>

          <div class="form-field">
            <label class="form-label">Catatan / Spesifikasi</label>
            <textarea
              v-model="form.keterangan"
              rows="3"
              class="form-textarea"
              placeholder="Tuliskan spesifikasi singkat / kelengkapan aset . . ."
            ></textarea>
          </div>
        </form>

        <!-- Footer diletakkan di luar <form> agar tombol Hapus Aset & Batal tidak pernah memicu submit -->
        <div class="form-aset-footer">
          <div>
            <DsButton
              v-if="isEdit"
              type="button"
              variant="danger"
              size="medium"
              @click="konfirmasiHapus"
            >
              Hapus Aset
            </DsButton>
          </div>

          <div class="form-aset-footer-right">
            <DsButton
              type="button"
              variant="secondary"
              size="medium"
              @click="kembali"
            >
              Batal
            </DsButton>
            <DsButton
              type="button"
              variant="primary"
              size="medium"
              @click="simpanForm"
            >
              {{ isEdit ? "Simpan Perubahan" : "Simpan Aset" }}
            </DsButton>
          </div>
        </div>
      </div>
    </DsCard>

    <!-- Modal Konfirmasi Hapus Aset -->
    <Teleport to="body">
      <DsModal
        v-model="modalHapusTerbuka"
        title="Hapus Aset?"
        subtitle="Data aset yang dihapus tidak dapat dikembalikan lagi."
      >
        <div class="hapus-confirm-box">
          <p class="hapus-confirm-text">
            Yakin ingin menghapus aset <strong>{{ form.nama }}</strong> ({{
              form.id
            }})?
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
            @click="eksekusiHapusAset"
          >
            Ya, Hapus Aset
          </DsButton>
        </div>
      </DsModal>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAsetStore } from "../stores/asetStore";
import { usePeminjamanStore } from "../stores/peminjamanStore";
import DsCard from "../components/Ds/DsCard.vue";
import DsInput from "../components/Ds/DsInput.vue";
import DsSelect from "../components/Ds/DsSelect.vue";
import DsCombobox from "../components/Ds/DsCombobox.vue";
import DsButton from "../components/Ds/DsButton.vue";
import DsModal from "../components/Ds/DsModal.vue";

// 1. Inisialisasi route, router, dan Pinia store aset & peminjaman
const route = useRoute();
const router = useRouter();
const asetStore = useAsetStore();
const peminjamanStore = usePeminjamanStore();

// 2. Deteksi mode berdasarkan keberadaan parameter :id pada URL (/aset/tambah vs /aset/:id/edit)
const isEdit = computed(() => Boolean(route.params.id));
const asetDitemukan = ref(true);
const statusAwal = ref("Tersedia");
const namaAwal = ref("");
const pesanError = ref("");
const modalHapusTerbuka = ref(false);
const hariIni = new Date().toISOString().slice(0, 10);

// Cek apakah aset lagi dalam siklus peminjaman aktif
const sedangDipinjam = computed(
  () => isEdit.value && statusAwal.value === "Dipinjam",
);

// 3. State form utama yang selalu di-reset bersih tiap kali mode/route berubah
const form = reactive({
  id: "",
  nama: "",
  kategori: "Laptop",
  nomorSeri: "",
  lokasi: "",
  kondisi: "Baik",
  status: "Tersedia",
  tanggalBeli: "",
  keterangan: "",
});

const kondisiBaikSangatBaik = computed(() =>
  ["Sangat Baik", "Baik"].includes(form.kondisi),
);

const panjangNomorSeriBersih = computed(
  () => String(form.nomorSeri || "").trim().length,
);

const nomorSeriTidakValid = computed(() => {
  if (isEdit.value) return false;
  return panjangNomorSeriBersih.value < 5;
});

// Deteksi duplikat kode aset secara real-time saat menambah aset baru
const kodeDuplikatRealTime = computed(() => {
  if (isEdit.value) return false;
  const kodeCek = String(form.id || "")
    .trim()
    .toUpperCase();
  if (!kodeCek) return false;
  return asetStore.daftarAset.some((a) => a.id.toUpperCase() === kodeCek);
});

// 4. Daftar saran unik untuk Kategori & Lokasi Penyimpanan
const daftarKategoriUnik = computed(() => {
  const kategoriDasar = [
    "Laptop",
    "Monitor",
    "Elektronik",
    "Multimedia",
    "Furnitur",
  ];
  return [...new Set([...kategoriDasar, ...asetStore.daftarKategoriUnik])];
});

const kategoriTersaring = computed(() => {
  const kata = String(form.kategori || "")
    .trim()
    .toLowerCase();
  if (!kata) return daftarKategoriUnik.value;
  const cocok = daftarKategoriUnik.value.filter((kat) =>
    kat.toLowerCase().includes(kata),
  );
  const persisSama = daftarKategoriUnik.value.some(
    (kat) => kat.toLowerCase() === kata,
  );
  return persisSama ? daftarKategoriUnik.value : cocok;
});

// Mengisi kolom kategori dengan pilihan yang diklik dari DsCombobox
function pilihKategori(kat) {
  form.kategori = kat;
}

const daftarLokasiUnik = computed(() => {
  const lokasiDasar = [
    "Gudang",
    "Ruang IT, Lantai 2",
    "Ruang Meeting Utama",
    "Ruang Operasional",
  ];
  const lokasiDariAset = asetStore.daftarAset
    .map((a) => (a.lokasi || "").trim())
    .filter(Boolean);
  return [...new Set([...lokasiDariAset, ...lokasiDasar])];
});

const lokasiTersaring = computed(() => {
  const kata = String(form.lokasi || "")
    .trim()
    .toLowerCase();
  if (!kata) return daftarLokasiUnik.value;
  const cocok = daftarLokasiUnik.value.filter((lok) =>
    lok.toLowerCase().includes(kata),
  );
  const persisSama = daftarLokasiUnik.value.some(
    (lok) => lok.toLowerCase() === kata,
  );
  return persisSama ? daftarLokasiUnik.value : cocok;
});

// Mengisi kolom lokasi dengan pilihan yang diklik dari DsCombobox
function pilihLokasi(lok) {
  form.lokasi = lok;
}

// Merapikan penulisan kategori/lokasi agar tidak duplikat beda huruf besar/kecil (misal "laptop" vs "Laptop")
function rapikanNilaiDenganDaftar(nilaiInput, daftarAcuan) {
  const bersih = String(nilaiInput || "").trim();
  if (!bersih) return "";
  const cocokPersis = daftarAcuan.find(
    (item) => item.toLowerCase() === bersih.toLowerCase(),
  );
  return cocokPersis || bersih;
}

const opsiKondisi = [
  { value: "Sangat Baik", label: "Sangat Baik" },
  { value: "Baik", label: "Baik" },
  { value: "Rusak Ringan", label: "Rusak Ringan" },
  { value: "Rusak Berat", label: "Rusak Berat" },
];

const opsiStatus = computed(() => [
  {
    value: "Tersedia",
    label: "Tersedia (Siap Dipinjam)",
    disabled: form.kondisi === "Rusak Berat",
  },
  {
    value: "Dipinjam",
    label: "Dipinjam (Otomatis via Transaksi)",
    disabled: true,
  },
  {
    value: "Perbaikan",
    label: "Maintenance / Dalam Perbaikan",
    disabled: kondisiBaikSangatBaik.value,
  },
]);

// Selaraskan status ketersediaan saat kondisi fisik berubah (kecuali saat sedang Dipinjam)
watch(
  () => form.kondisi,
  (kondisiBaru) => {
    if (sedangDipinjam.value) return;
    if (
      ["Sangat Baik", "Baik"].includes(kondisiBaru) &&
      form.status === "Perbaikan"
    ) {
      form.status = "Tersedia";
    } else if (kondisiBaru === "Rusak Berat" && form.status === "Tersedia") {
      form.status = "Perbaikan";
    }
  },
);

// 5. Mengisi atau mereset isi form sesuai mode (Tambah Aset baru vs Edit Aset lama)
function muatForm() {
  asetStore.muatAset();
  peminjamanStore.muatPeminjaman();
  pesanError.value = "";
  modalHapusTerbuka.value = false;

  if (isEdit.value) {
    const dataLama = asetStore.ambilAsetById(route.params.id);
    if (!dataLama) {
      asetDitemukan.value = false;
      namaAwal.value = "";
      return;
    }
    asetDitemukan.value = true;
    statusAwal.value = dataLama.status;
    namaAwal.value = dataLama.nama;
    Object.assign(form, { ...dataLama });
  } else {
    asetDitemukan.value = true;
    statusAwal.value = "Tersedia";
    namaAwal.value = "";
    Object.assign(form, {
      id: asetStore.buatIdOtomatis(),
      nama: "",
      kategori: "Laptop",
      nomorSeri: "",
      lokasi: "",
      kondisi: "Baik",
      status: "Tersedia",
      tanggalBeli: hariIni,
      keterangan: "",
    });
  }
}

// Jalankan muatForm saat pertama dibuka DAN setiap kali route.params.id berubah
watch(() => route.params.id, muatForm, { immediate: true });

// 6. Mengarahkan pengguna kembali ke halaman sebelumnya (Detail Aset atau Daftar Aset)
function kembali() {
  if (isEdit.value && asetDitemukan.value) {
    router.push({ path: `/aset/${route.params.id}`, query: route.query });
  } else {
    router.push({ path: "/aset", query: route.query });
  }
}

// 7. Mencatat atau menutup log riwayat perbaikan secara otomatis saat status Maintenance berubah
function sinkronLogMaintenance(asetData, statusSebelumnya) {
  peminjamanStore.muatPeminjaman();
  const masukMaintenance =
    asetData.status === "Perbaikan" &&
    (!isEdit.value || statusSebelumnya !== "Perbaikan");
  const keluarMaintenance =
    isEdit.value &&
    statusSebelumnya === "Perbaikan" &&
    asetData.status !== "Perbaikan";

  if (masukMaintenance) {
    const detailKerusakan = asetData.keterangan
      ? `Barang rusak dan lagi diperbaiki (${asetData.keterangan})`
      : "Barang rusak dan lagi diperbaiki";

    peminjamanStore.daftarPeminjaman.unshift({
      id: `MNT-${Date.now()}`,
      kodeAset: asetData.id,
      namaAset: asetData.nama,
      kodePeminjam: "MAINTENANCE",
      namaPeminjam: "Tim Maintenance / IT",
      divisi: "Perbaikan Inventaris",
      tglPinjam: hariIni,
      estimasiKembali: "",
      tglKembali: "",
      keperluan: detailKerusakan,
      catatanPengembalian: "",
      isMaintenance: true,
      status: "Maintenance",
    });
    localStorage.setItem(
      "simaset_peminjaman",
      JSON.stringify(peminjamanStore.daftarPeminjaman),
    );
  } else if (keluarMaintenance) {
    const logAktif = peminjamanStore.daftarPeminjaman.find(
      (p) => p.kodeAset === asetData.id && p.status === "Maintenance",
    );
    if (logAktif) {
      logAktif.status = "Dikembalikan";
      logAktif.tglKembali = hariIni;
      logAktif.catatanPengembalian =
        "Perbaikan selesai, barang siap digunakan kembali";
      localStorage.setItem(
        "simaset_peminjaman",
        JSON.stringify(peminjamanStore.daftarPeminjaman),
      );
    }
  }
}

// 8. Memeriksa semua isian form lalu menyimpan aset baru atau perubahan ke Pinia Store
function simpanForm() {
  pesanError.value = "";

  if (!form.nama.trim()) {
    pesanError.value = "Nama aset wajib diisi.";
    return;
  }
  if (!form.id.trim()) {
    pesanError.value = "Kode aset wajib diisi.";
    return;
  }

  const nomorSeriTrim = String(form.nomorSeri || "").trim();
  if (!isEdit.value && !nomorSeriTrim) {
    pesanError.value =
      "Nomor seri (Serial Number) wajib diisi dan tidak boleh kosong.";
    return;
  }
  if (!isEdit.value && nomorSeriTrim.length < 5) {
    pesanError.value = "Nomor seri (Serial Number) minimal harus 5 karakter.";
    return;
  }

  const kategoriFinal = rapikanNilaiDenganDaftar(
    form.kategori,
    daftarKategoriUnik.value,
  );
  if (!kategoriFinal) {
    pesanError.value = "Kategori aset wajib dipilih atau diisi.";
    return;
  }

  const lokasiFinal = rapikanNilaiDenganDaftar(
    form.lokasi,
    daftarLokasiUnik.value,
  );
  if (!lokasiFinal) {
    pesanError.value = "Lokasi penyimpanan aset wajib diisi.";
    return;
  }

  if (form.tanggalBeli && form.tanggalBeli > hariIni) {
    pesanError.value =
      "Tanggal pembelian tidak boleh melebihi tanggal hari ini.";
    return;
  }

  const idLama = isEdit.value ? String(route.params.id).toUpperCase() : "";
  const idBersih = isEdit.value ? idLama : form.id.trim().toUpperCase();

  // Cegah duplikat kode aset saat Tambah Aset
  if (!isEdit.value) {
    const kodeSudahAda = asetStore.daftarAset.some(
      (a) => a.id.toUpperCase() === idBersih,
    );
    if (kodeSudahAda) {
      pesanError.value = `Kode aset "${idBersih}" sudah digunakan. Gunakan kode lain.`;
      return;
    }
  }

  // Jaga integritas alur peminjaman & kondisi fisik
  if (sedangDipinjam.value) {
    form.status = "Dipinjam";
  } else if (kondisiBaikSangatBaik.value && form.status === "Perbaikan") {
    form.status = "Tersedia";
  } else if (form.kondisi === "Rusak Berat" && form.status === "Tersedia") {
    form.status = "Perbaikan";
  } else if (!isEdit.value && form.kondisi === "Rusak Berat") {
    form.status = "Perbaikan";
  }

  form.id = idBersih;
  form.nama = form.nama.trim();
  form.nomorSeri = nomorSeriTrim;
  form.lokasi = lokasiFinal;
  form.keterangan = (form.keterangan || "").trim();
  form.kategori = kategoriFinal;

  if (isEdit.value) {
    const namaSebelumnya = namaAwal.value;
    asetStore.ubahAset(idLama, form);
    peminjamanStore.sinkronkanAset({
      id: form.id,
      namaLama: namaSebelumnya,
      nama: form.nama,
    });
    peminjamanStore.muatPeminjaman();
    sinkronLogMaintenance({ ...form }, statusAwal.value);
    router.push({ path: `/aset/${form.id}`, query: route.query });
  } else {
    asetStore.tambahAset(form);
    sinkronLogMaintenance({ ...form }, "Tersedia");
    router.push("/aset");
  }
}

// 9. Membuka modal konfirmasi hapus aset dengan perlindungan jika aset sedang dipinjam
function konfirmasiHapus() {
  pesanError.value = "";
  const statusCek = String(statusAwal.value || "")
    .trim()
    .toLowerCase();
  if (statusCek === "dipinjam") {
    pesanError.value =
      "Aset yang sedang dipinjam tidak dapat dihapus sebelum dikembalikan.";
    return;
  }
  modalHapusTerbuka.value = true;
}

// 10. Menjalankan penghapusan aset setelah dikonfirmasi melalui DsModal
function eksekusiHapusAset() {
  asetStore.hapusAset(form.id);
  modalHapusTerbuka.value = false;
  router.push("/aset");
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

.form-aset-card {
  width: 100%;
  max-width: 620px;
  margin: 0 auto;
  padding: 0 !important;
  border-radius: 16px !important;
  overflow: visible !important;
  background-color: #ffffff;
}

.form-aset-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 20px 24px 16px 24px;
  border-bottom: 1px solid #f1f5f9;
}

.form-aset-title {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
}

.form-aset-subtitle {
  margin: 4px 0 0 0;
  font-size: 0.8rem;
  color: #64748b;
}

.form-aset-body {
  padding: 20px 24px 24px 24px;
}

.form-aset-row {
  align-items: start;
}

.kode-error-hint {
  margin: 6px 0 0 0;
  font-size: 0.78rem;
  font-weight: 500;
  color: #dc2626;
  line-height: 1.4;
}

.status-info-hint {
  margin: 6px 0 0 0;
  font-size: 0.78rem;
  color: #1d4ed8;
  background-color: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 8px;
  padding: 8px 12px;
  line-height: 1.45;
}

.status-lock-hint {
  margin: 6px 0 0 0;
  font-size: 0.78rem;
  color: #b45309;
  background-color: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  padding: 8px 12px;
  line-height: 1.45;
}

.form-aset-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 8px;
}

.form-aset-footer-right {
  display: flex;
  gap: 10px;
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

@media (max-width: 640px) {
  .form-aset-head {
    padding: 18px 16px 14px 16px;
  }

  .form-aset-body {
    padding: 16px;
  }

  .form-aset-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
}
</style>
