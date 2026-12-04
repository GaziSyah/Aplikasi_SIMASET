import { ref, computed } from "vue";

// State bersama (Single Source of Truth) agar seluruh halaman membaca data yang sama
const daftarKaryawan = ref([]);
const sudahDimuat = ref(false);

const dataAwalKaryawan = [
  {
    kode: "KRY-01",
    nama: "Agus Supriadidi",
    alamat: "Jl. Raden Patah No. 11, Batam Center",
    divisi: "Divisi IT",
    role: "Superadmin",
    email: "superadmin@simaset.id",
    password: "123456",
  },
  {
    kode: "KRY-02",
    nama: "Bambang Yudi Sadeo",
    alamat: "Bengkong Langit, blok B no 223",
    divisi: "Divisi IT",
    role: "Admin",
    email: "admin@simaset.id",
    password: "123456",
  },
  {
    kode: "KRY-03",
    nama: "Mariana Budy",
    alamat: "Taman Raya thp 3, Batam Kota",
    divisi: "Divisi Keuangan",
    role: "Staff",
    email: "budy@simaset.id",
    password: "123456",
  },
  {
    kode: "KRY-04",
    nama: "Alex Santoso",
    alamat: "Bengkong Harapan II Blok P no. 161",
    divisi: "Divisi Operasional",
    role: "Staff",
    email: "alex@simaset.id",
    password: "123456",
  },
  {
    kode: "KRY-05",
    nama: "Rina Kusuma",
    alamat: "Komp. Orchid Blok D no. 2",
    divisi: "Divisi Sales",
    role: "Staff",
    email: "rina@simaset.id",
    password: "123456",
  },
  {
    kode: "KRY-06",
    nama: "Dedi Kurniawan",
    alamat: "Batu Aji Permai Blok C No. 14",
    divisi: "Divisi Operasional",
    role: "Staff",
    email: "dedi@simaset.id",
    password: "123456",
  },
];

function simpanKeStorage() {
  localStorage.setItem(
    "simaset_karyawan",
    JSON.stringify(daftarKaryawan.value),
  );
}

export function useKaryawan() {
  // Muat data dari localStorage dan sesuaikan password lama (< 6 karakter) ke default '123456'
  function muatKaryawan() {
    const tersimpan = localStorage.getItem("simaset_karyawan");
    if (tersimpan) {
      const parsed = JSON.parse(tersimpan);
      let adaPerubahan = false;
      daftarKaryawan.value = parsed.map((k) => {
        if (!k.password || k.password.length < 6) {
          adaPerubahan = true;
          return { ...k, password: "123456" };
        }
        return k;
      });
      if (adaPerubahan) simpanKeStorage();
    } else {
      daftarKaryawan.value = dataAwalKaryawan;
      simpanKeStorage();
    }
    sudahDimuat.value = true;
  }

  if (!sudahDimuat.value) {
    muatKaryawan();
  }

  // Daftar divisi unik otomatis untuk dropdown filter & modal
  const daftarDivisiUnik = computed(() => {
    const semua = daftarKaryawan.value
      .map((k) => k.divisi.trim())
      .filter(Boolean);
    return [...new Set(semua)];
  });

  // Generator kode karyawan berikutnya (KRY-07, dst.)
  function buatKodeOtomatis() {
    const maxAngka = daftarKaryawan.value.reduce((max, item) => {
      const angka = parseInt(item.kode.replace("KRY-", ""), 10);
      return !isNaN(angka) && angka > max ? angka : max;
    }, 0);
    return `KRY-${String(maxAngka + 1).padStart(2, "0")}`;
  }

  // Tambah karyawan baru dengan password default minimal 6 karakter ('123456')
  function tambahKaryawan(dataBaru) {
    const emailBersih = (
      dataBaru.email || `${dataBaru.kode.toLowerCase()}@simaset.id`
    )
      .trim()
      .toLowerCase();

    daftarKaryawan.value.push({
      ...dataBaru,
      email: emailBersih,
      password:
        dataBaru.password && dataBaru.password.length >= 6
          ? dataBaru.password
          : "123456",
    });
    simpanKeStorage();
  }

  // Perbarui data karyawan yang sudah ada (termasuk email & password)
  function ubahKaryawan(kodeLama, dataUpdate) {
    const index = daftarKaryawan.value.findIndex((k) => k.kode === kodeLama);
    if (index !== -1) {
      const emailBersih = (
        dataUpdate.email || `${dataUpdate.kode.toLowerCase()}@simaset.id`
      )
        .trim()
        .toLowerCase();

      daftarKaryawan.value[index] = {
        ...dataUpdate,
        email: emailBersih,
      };
      simpanKeStorage();
    }
  }

  // Hapus karyawan berdasarkan kode
  function hapusKaryawanByKode(kode) {
    daftarKaryawan.value = daftarKaryawan.value.filter((k) => k.kode !== kode);
    simpanKeStorage();
  }

  // Validasi login dari email atau kode karyawan (case-sensitive: huruf besar/kecil harus persis)
  function cekLoginKaryawan(identitasInput, passwordInput) {
    const input = identitasInput.trim();
    const cocok = daftarKaryawan.value.find((k) => {
      const emailKaryawan = (
        k.email || `${k.kode.toLowerCase()}@simaset.id`
      ).trim();
      return (
        (emailKaryawan === input || k.kode === input) &&
        (k.password || "123456") === passwordInput
      );
    });

    if (!cocok) return null;

    return {
      kode: cocok.kode,
      email: cocok.email || `${cocok.kode.toLowerCase()}@simaset.id`,
      nama: cocok.nama,
      role: cocok.role.toLowerCase(),
      jabatan: `${cocok.role} - ${cocok.divisi}`,
    };
  }

  return {
    daftarKaryawan,
    daftarDivisiUnik,
    muatKaryawan,
    buatKodeOtomatis,
    tambahKaryawan,
    ubahKaryawan,
    hapusKaryawanByKode,
    cekLoginKaryawan,
  };
}
