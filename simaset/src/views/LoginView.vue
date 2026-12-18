<template>
  <div class="login-page">
    <div class="login-container">
      <!-- Brand Header SIMASET -->
      <div class="login-brand">
        <div class="brand-logo">S</div>
        <div class="brand-text">
          <h1 class="brand-title">SIMASET</h1>
          <span class="brand-subtitle">Sistem Manajemen Informasi Aset</span>
        </div>
      </div>

      <!-- Kartu Form Login -->
      <DsCard variant="elevated" class="login-card">
        <div class="login-card-header">
          <h2 class="login-heading">Masuk ke Akun</h2>
          <p class="login-desc">Masukkan email / kode karyawan anda</p>
        </div>

        <form class="login-form form-stack" @submit.prevent="handleLogin">
          <!-- Kotak Peringatan Merah Saat Kosong / Salah -->
          <div v-if="pesanError" class="alert-error" role="alert">
            {{ pesanError }}
          </div>

          <DsInput
            v-model="identitas"
            label="Email atau kode Karyawan"
            placeholder="karyawan@simaset.id"
          />

          <div class="password-wrapper">
            <DsInput
              v-model="password"
              label="Password"
              :type="tampilPassword ? 'text' : 'password'"
              placeholder="Minimal 6 karakter"
            />
            <button
              type="button"
              class="toggle-pass-btn"
              :title="tampilPassword ? 'Sembunyikan password' : 'Lihat password'"
              @click="tampilPassword = !tampilPassword"
            >
              {{ tampilPassword ? 'Sembunyikan' : 'Lihat' }}
            </button>
          </div>

          <div class="login-action">
            <DsButton type="submit" variant="primary" size="medium" class="btn-masuk">
              Masuk
            </DsButton>
          </div>
        </form>
      </DsCard>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useKaryawan } from '../composables/useKaryawan'
import { labelRoleTampil } from '../composables/useAuth'
import DsCard from '../components/Ds/DsCard.vue'
import DsInput from '../components/Ds/DsInput.vue'
import DsButton from '../components/Ds/DsButton.vue'

const router = useRouter()
const { daftarKaryawan, muatKaryawan } = useKaryawan()

const identitas = ref('')
const password = ref('')
const pesanError = ref('')
const tampilPassword = ref(false)

onMounted(() => {
  muatKaryawan()
})

function handleLogin() {
  pesanError.value = ''

  const inputUser = identitas.value.trim()
  const inputPass = password.value.trim()

  if (!inputUser && !inputPass) {
    pesanError.value = 'Email / kode karyawan dan password wajib diisi.'
    return
  }
  if (!inputUser) {
    pesanError.value = 'Email atau kode karyawan wajib diisi.'
    return
  }
  if (!inputPass) {
    pesanError.value = 'Password wajib diisi.'
    return
  }
  if (inputPass.length < 6) {
    pesanError.value = 'Password minimal 6 karakter.'
    return
  }

  muatKaryawan()
  const cocok = daftarKaryawan.value.find((k) => {
    const emailKaryawan = (k.email || `${k.kode.toLowerCase()}@simaset.id`).toLowerCase()
    return (
      emailKaryawan === inputUser.toLowerCase() ||
      k.kode.toLowerCase() === inputUser.toLowerCase()
    )
  })

  if (!cocok || (cocok.password || '123456') !== inputPass) {
    pesanError.value = 'Email / kode karyawan atau password tidak sesuai.'
    return
  }

  const roleNormal = cocok.role.toLowerCase()
  sessionStorage.setItem(
    'simaset_user',
    JSON.stringify({
      kode: cocok.kode,
      email: cocok.email || `${cocok.kode.toLowerCase()}@simaset.id`,
      nama: cocok.nama,
      role: roleNormal,
      jabatan: `${labelRoleTampil(roleNormal)} - ${cocok.divisi}`
    })
  )

  router.push('/')
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background-color: #0b162c;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px 16px;
  box-sizing: border-box;
}

.login-container {
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-logo {
  width: 38px;
  height: 38px;
  background-color: #2563eb;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 1.15rem;
  color: #ffffff;
  flex-shrink: 0;
}

.brand-text {
  display: flex;
  flex-direction: column;
}

.brand-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.5px;
}

.brand-subtitle {
  font-size: 0.74rem;
  color: #94a3b8;
}

.login-card {
  width: 100%;
  padding: 0 !important;
  border-radius: 16px !important;
  overflow: hidden;
  background-color: #ffffff;
}

.login-card-header {
  padding: 24px 24px 16px 24px;
  border-bottom: 1px solid #f1f5f9;
}

.login-heading {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}

.login-desc {
  margin: 4px 0 0 0;
  font-size: 0.82rem;
  color: #64748b;
}

.login-form {
  padding: 20px 24px 24px 24px;
}

.password-wrapper {
  position: relative;
}

.password-wrapper :deep(input) {
  padding-right: 98px;
}

.toggle-pass-btn {
  position: absolute;
  right: 8px;
  bottom: 7px;
  z-index: 2;
  background-color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #2563eb;
  cursor: pointer;
  padding: 4px 8px;
  line-height: 1.2;
}

.toggle-pass-btn:hover {
  text-decoration: underline;
  background-color: #eff6ff;
}

.login-action {
  display: flex;
  justify-content: center;
  margin-top: 4px;
}

.btn-masuk {
  min-width: 110px;
}

@media (max-width: 480px) {
  .login-card-header {
    padding: 20px 18px 14px 18px;
  }

  .login-form {
    padding: 16px 18px 20px 18px;
  }

  .btn-masuk {
    width: 100%;
  }
}
</style>