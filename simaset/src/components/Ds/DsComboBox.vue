<template>
  <div ref="rootRef" :class="['ds-combo-wrap', { 'ds-combo-wrap--open': terbuka }]">
    <div class="ds-combo-input-box">
      <DsInput
        :model-value="modelValue"
        :label="label"
        :placeholder="placeholder"
        :disabled="disabled"
        @update:model-value="handleUpdateValue"
        @focus="handleFocus"
        @input="handleInput"
        @blur="handleBlur"
      />
      <button
        v-if="!disabled"
        type="button"
        class="ds-combo-toggle-btn"
        :aria-label="ariaLabel"
        @mousedown.prevent="toggleDropdown"
      >
        <svg
          :class="['ds-combo-chevron', { 'ds-combo-chevron--open': terbuka }]"
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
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

      <div v-if="terbuka && !disabled" class="ds-combo-dropdown-menu">
        <div v-if="items.length > 0" class="ds-combo-dropdown-list">
          <button
            v-for="(item, index) in items"
            :key="ambilKey(item, index)"
            type="button"
            :class="[
              'ds-combo-dropdown-item',
              { 'ds-combo-dropdown-item--active': cekAktif(item) }
            ]"
            @mousedown.prevent="pilihItem(item)"
          >
            <slot name="item" :item="item" :active="cekAktif(item)">
              <span class="ds-combo-item-text">{{ ambilLabel(item) }}</span>
              <span v-if="cekAktif(item)" class="ds-combo-check">✓</span>
            </slot>
          </button>
        </div>

        <div
          v-else
          :class="[
            'ds-combo-dropdown-empty',
            { 'ds-combo-dropdown-empty--danger': emptyDanger }
          ]"
        >
          <slot name="empty">
            {{ emptyText || 'Tidak ada data yang cocok.' }}
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>

<!-- State modul bersama agar hanya 1 DsCombobox yang terbuka dalam satu waktu -->
<script>
import { ref } from 'vue'

let urutanCombo = 0
const activeComboId = ref(null)
</script>

<script setup>
import { ref as localRef, computed, onMounted, onBeforeUnmount } from 'vue'
import DsInput from './DsInput.vue'

// 1. Properti yang bisa dikirim dari halaman pemakai komponen
const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  label: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: ''
  },
  items: {
    type: Array,
    default: () => []
  },
  itemKey: {
    type: [String, Function],
    default: ''
  },
  itemLabel: {
    type: [String, Function],
    default: ''
  },
  itemActive: {
    type: Function,
    default: null
  },
  emptyText: {
    type: String,
    default: ''
  },
  emptyDanger: {
    type: Boolean,
    default: false
  },
  ariaLabel: {
    type: String,
    default: 'Tampilkan daftar pilihan'
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

// 2. Event yang dikirim kembali ke halaman pemakai
const emit = defineEmits(['update:modelValue', 'select', 'focus', 'input', 'blur'])

const rootRef = localRef(null)
const comboId = ++urutanCombo
const terbuka = computed(() => activeComboId.value === comboId)
let timerBlur = null

function bukaDropdown() {
  clearTimeout(timerBlur)
  activeComboId.value = comboId
}

function tutupDropdown() {
  clearTimeout(timerBlur)
  if (activeComboId.value === comboId) {
    activeComboId.value = null
  }
}

// Tutup dropdown saat klik di luar komponen (berguna jika dibuka lewat tombol panah)
function handleClickOutside(event) {
  if (!terbuka.value || !rootRef.value) return
  if (!rootRef.value.contains(event.target)) {
    tutupDropdown()
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside)
})

onBeforeUnmount(() => {
  clearTimeout(timerBlur)
  document.removeEventListener('mousedown', handleClickOutside)
  if (activeComboId.value === comboId) {
    activeComboId.value = null
  }
})

// Meneruskan perubahan teks ketikan ke v-model milik parent
function handleUpdateValue(nilai) {
  emit('update:modelValue', nilai)
}

// Membuka dropdown saat kotak input diklik/difokuskan
function handleFocus(event) {
  if (props.disabled) return
  bukaDropdown()
  emit('focus', event)
}

// Memastikan dropdown tetap terbuka saat user sedang mengetik
function handleInput(event) {
  if (props.disabled) return
  bukaDropdown()
  emit('input', event)
}

// Menutup dropdown dengan jeda singkat supaya klik pada item sempat terbaca dulu
function handleBlur(event) {
  clearTimeout(timerBlur)
  timerBlur = setTimeout(() => {
    if (activeComboId.value === comboId) {
      activeComboId.value = null
    }
  }, 150)
  emit('blur', event)
}

// Membuka atau menutup dropdown lewat tombol panah di kanan input
function toggleDropdown() {
  if (props.disabled) return
  if (terbuka.value) {
    tutupDropdown()
  } else {
    bukaDropdown()
    emit('focus')
  }
}

// Mengirim item yang dipilih ke parent lalu menutup dropdown
function pilihItem(item) {
  emit('select', item)
  tutupDropdown()
}

// Menentukan key unik untuk setiap baris daftar (bisa dari teks biasa atau objek)
function ambilKey(item, index) {
  if (typeof props.itemKey === 'function') return props.itemKey(item)
  if (props.itemKey && item && typeof item === 'object') return item[props.itemKey]
  return typeof item === 'string' || typeof item === 'number' ? item : index
}

// Mengambil teks tampilan default untuk satu baris item
function ambilLabel(item) {
  if (typeof props.itemLabel === 'function') return props.itemLabel(item)
  if (props.itemLabel && item && typeof item === 'object') return item[props.itemLabel]
  return String(item ?? '')
}

// Mengecek apakah item tersebut sedang aktif/terpilih untuk menampilkan tanda centang
function cekAktif(item) {
  if (typeof props.itemActive === 'function') return props.itemActive(item)
  const teks = ambilLabel(item).trim().toLowerCase()
  return String(props.modelValue || '').trim().toLowerCase() === teks && teks !== ''
}
</script>

<style scoped>
.ds-combo-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}

.ds-combo-wrap--open {
  z-index: 65;
}

.ds-combo-input-box {
  position: relative !important;
  width: 100%;
}

.ds-combo-input-box :deep(input) {
  padding-right: 34px !important;
}

.ds-combo-toggle-btn {
  position: absolute !important;
  right: 8px;
  bottom: 7px;
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 4px;
  color: #475569;
  cursor: pointer;
  z-index: 2;
}

.ds-combo-toggle-btn:hover {
  background-color: #f1f5f9;
  color: #0f172a;
}

.ds-combo-chevron {
  transition: transform 0.15s ease;
}

.ds-combo-chevron--open {
  transform: rotate(180deg);
}

.ds-combo-dropdown-menu {
  position: absolute !important;
  top: calc(100% + 2px);
  left: 0;
  right: 0;
  z-index: 60;
  background-color: #ffffff;
  border: 1px solid #94a3b8;
  border-radius: 6px;
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.14);
  overflow: hidden;
}

.ds-combo-dropdown-list {
  display: flex;
  flex-direction: column;
  max-height: 175px;
  overflow-y: auto;
  padding: 2px 0;
}

.ds-combo-dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  margin: 0;
  background: transparent;
  border: none;
  font-family: inherit;
  font-size: 0.84rem;
  line-height: 1.25;
  color: #0f172a;
  text-align: left;
  cursor: pointer;
}

.ds-combo-item-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ds-combo-dropdown-item:hover {
  background-color: #2563eb;
  color: #ffffff;
}

.ds-combo-dropdown-item:hover :deep(.combo-item-sub),
.ds-combo-dropdown-item:hover :deep(.combo-check),
.ds-combo-dropdown-item:hover .ds-combo-check {
  color: #e0e7ff;
}

.ds-combo-dropdown-item--active {
  background-color: #eff6ff;
  color: #1d4ed8;
  font-weight: 600;
}

.ds-combo-check {
  font-size: 0.78rem;
  font-weight: 700;
  color: #2563eb;
  flex-shrink: 0;
}

.ds-combo-dropdown-empty {
  padding: 7px 10px;
  font-size: 0.78rem;
  line-height: 1.3;
  color: #475569;
}

.ds-combo-dropdown-empty--danger {
  background-color: #fef2f2;
  color: #b91c1c;
}

@media (max-width: 640px) {
  .ds-combo-dropdown-list {
    max-height: 150px;
  }

  .ds-combo-dropdown-item {
    padding: 7px 9px;
    font-size: 0.8rem;
  }
}
</style>