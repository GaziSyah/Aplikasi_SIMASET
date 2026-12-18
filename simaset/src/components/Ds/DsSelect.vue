<template>
  <div ref="selectRootRef" class="ds-select-group">
    <!-- 1. Label muncul jika prop label diisi -->
    <label v-if="label" :id="labelId">{{ label }}</label>

    <!-- 2. Wrapper Custom Dropdown agar lebar menu selalu terkunci mengikuti trigger -->
    <div class="ds-select-wrap">
      <button
        type="button"
        class="ds-select-trigger"
        :class="{
          'ds-select--open': menuTerbuka,
          'ds-select--error': Boolean(error),
          'ds-select--disabled': disabled
        }"
        :disabled="disabled"
        :aria-expanded="menuTerbuka"
        :aria-labelledby="label ? labelId : undefined"
        aria-haspopup="listbox"
        @click="toggleMenu"
        @keydown.down.prevent="bukaDanFokus"
        @keydown.up.prevent="bukaDanFokus"
        @keydown.esc="tutupMenu"
      >
        <span class="ds-select-value" :class="{ 'ds-select-placeholder': !opsiTerpilih }">
          {{ opsiTerpilih ? opsiTerpilih.label : placeholder }}
        </span>
        <svg
          class="ds-select-chevron"
          :class="{ 'ds-select-chevron--open': menuTerbuka }"
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 7.5L10 12.5L15 7.5"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>

      <!-- 3. Daftar Pilihan (Lebar 100% mengikuti trigger, tidak melar keluar modal di mobile) -->
      <div v-if="menuTerbuka" class="ds-select-menu" role="listbox">
        <div v-if="options.length === 0" class="ds-select-empty">
          Tidak ada pilihan tersedia
        </div>
        <button
          v-for="opt in options"
          :key="String(opt.value)"
          type="button"
          role="option"
          class="ds-select-option"
          :class="{
            'ds-select-option--selected': isTerpilih(opt.value),
            'ds-select-option--disabled': Boolean(opt.disabled)
          }"
          :aria-selected="isTerpilih(opt.value)"
          :disabled="Boolean(opt.disabled)"
          @click="pilihOpsi(opt)"
        >
          <span class="ds-select-option-label">{{ opt.label }}</span>
          <span v-if="isTerpilih(opt.value)" class="ds-select-check" aria-hidden="true">✓</span>
        </button>
      </div>
    </div>

    <!-- 4. Pesan Error -->
    <small v-if="error" class="ds-select__error-msg">{{ error }}</small>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

// 1. Definisi Props & Emit (tetap kompatibel dengan v-model dan :disabled yang sudah ada)
const props = defineProps({
  label: String,
  error: String,
  disabled: {
    type: Boolean,
    default: false
  },
  placeholder: {
    type: String,
    default: 'Pilih salah satu...'
  },
  modelValue: [String, Number],
  options: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:modelValue'])

// 2. State internal kontrol buka/tutup menu dropdown
const selectRootRef = ref(null)
const menuTerbuka = ref(false)
const labelId = `ds-select-label-${Math.random().toString(36).slice(2, 9)}`

// 3. Cari opsi yang sedang terpilih berdasarkan modelValue
const opsiTerpilih = computed(() =>
  props.options.find((opt) => String(opt.value) === String(props.modelValue)) || null
)

function isTerpilih(nilaiOpsi) {
  return String(nilaiOpsi) === String(props.modelValue)
}

// 4. Kontrol buka, tutup, dan pilih item
function toggleMenu() {
  if (props.disabled) return
  menuTerbuka.value = !menuTerbuka.value
}

function bukaDanFokus() {
  if (props.disabled) return
  menuTerbuka.value = true
}

function tutupMenu() {
  menuTerbuka.value = false
}

function pilihOpsi(opt) {
  if (opt.disabled || props.disabled) return
  emit('update:modelValue', opt.value)
  menuTerbuka.value = false
}

// 5. Tutup menu otomatis saat pengguna klik di luar komponen
function handleKlikLuar(event) {
  if (selectRootRef.value && !selectRootRef.value.contains(event.target)) {
    menuTerbuka.value = false
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleKlikLuar)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleKlikLuar)
})
</script>

<style scoped>
.ds-select-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
  text-align: left;
  width: 100%;
  min-width: 0;
}

label {
  color: var(--color-text, #212529);
  font-weight: 600;
  font-size: 0.9rem;
}

.ds-select-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}

.ds-select-trigger {
  width: 100%;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background-color: var(--color-surface, #ffffff);
  color: var(--color-text, #212529);
  border: 1px solid var(--color-border, #cbd5e1);
  padding: 10px 12px;
  border-radius: 6px;
  outline: none;
  font-family: inherit;
  font-size: 0.92rem;
  line-height: 1.35;
  text-align: left;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  cursor: pointer;
}

.ds-select-trigger:focus,
.ds-select--open {
  border-color: var(--color-navy-500, #2563eb);
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
}

.ds-select--disabled {
  background-color: #f1f5f9;
  color: #64748b;
  border-color: #cbd5e1;
  cursor: not-allowed;
}

.ds-select-value {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ds-select-placeholder {
  color: #94a3b8;
}

.ds-select-chevron {
  flex-shrink: 0;
  color: #475569;
  transition: transform 0.15s ease;
}

.ds-select-chevron--open {
  transform: rotate(180deg);
}

/* Menu Popup: terkunci pas 100% mengikuti lebar kotak select agar tidak melar di mobile */
.ds-select-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  width: 100%;
  max-width: 100%;
  max-height: 210px;
  overflow-y: auto;
  overflow-x: hidden;
  z-index: 80;
  background-color: #ffffff;
  border: 1px solid #94a3b8;
  border-radius: 8px;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.16);
  padding: 4px;
  box-sizing: border-box;
}

.ds-select-option {
  width: 100%;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  margin: 0;
  background: transparent;
  border: none;
  border-radius: 6px;
  font-family: inherit;
  font-size: 0.85rem;
  line-height: 1.35;
  color: #0f172a;
  text-align: left;
  cursor: pointer;
}

.ds-select-option:hover:not(:disabled) {
  background-color: #2563eb;
  color: #ffffff;
}

.ds-select-option:hover:not(:disabled) .ds-select-check {
  color: #ffffff;
}

.ds-select-option--selected {
  background-color: #eff6ff;
  color: #1d4ed8;
  font-weight: 600;
}

.ds-select-option--disabled {
  color: #94a3b8;
  cursor: not-allowed;
}

.ds-select-option-label {
  flex: 1;
  min-width: 0;
  white-space: normal;
  word-break: break-word;
}

.ds-select-check {
  flex-shrink: 0;
  font-size: 0.8rem;
  font-weight: 700;
  color: #2563eb;
}

.ds-select-empty {
  padding: 8px 10px;
  font-size: 0.8rem;
  color: #64748b;
}

.ds-select--error {
  border-color: var(--color-danger-500, #ff4757) !important;
}

.ds-select__error-msg {
  color: var(--color-danger-500, #ff4757);
  font-size: 12px;
  font-weight: 500;
}

@media (max-width: 640px) {
  .ds-select-trigger {
    padding: 9px 10px;
    font-size: 0.84rem;
  }

  .ds-select-menu {
    max-height: 185px;
  }

  .ds-select-option {
    padding: 7px 8px;
    font-size: 0.8rem;
  }
}
</style>