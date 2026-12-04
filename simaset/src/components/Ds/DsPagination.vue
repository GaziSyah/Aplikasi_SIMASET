<template>
  <div class="ds-pagination-footer">
    <span class="ds-pagination-info">
      Menampilkan {{ mulai }}-{{ selesai }} dari {{ totalItems }} {{ labelItem }}
    </span>

    <div v-if="totalPages > 0" class="ds-pagination-controls">
      <button
        type="button"
        class="ds-page-btn"
        :disabled="currentPage === 1"
        @click="$emit('update:currentPage', currentPage - 1)"
      >
        &lt;
      </button>

      <button
        v-for="nomor in totalPages"
        :key="nomor"
        type="button"
        :class="['ds-page-btn', { 'ds-page-btn--active': currentPage === nomor }]"
        @click="$emit('update:currentPage', nomor)"
      >
        {{ nomor }}
      </button>

      <button
        type="button"
        class="ds-page-btn"
        :disabled="currentPage === totalPages"
        @click="$emit('update:currentPage', currentPage + 1)"
      >
        &gt;
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  currentPage: { type: Number, default: 1 },
  totalItems: { type: Number, default: 0 },
  perPage: { type: Number, default: 5 },
  labelItem: { type: String, default: 'Data' }
})

defineEmits(['update:currentPage'])

const totalPages = computed(() => Math.ceil(props.totalItems / props.perPage))

const mulai = computed(() => {
  if (props.totalItems === 0) return 0
  return (props.currentPage - 1) * props.perPage + 1
})

const selesai = computed(() => {
  return Math.min(props.currentPage * props.perPage, props.totalItems)
})
</script>

<style scoped>
.ds-pagination-footer {
  padding: 14px 20px;
  font-size: 0.8rem;
  color: #64748b;
  background-color: var(--color-surface, #ffffff);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.ds-pagination-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ds-page-btn {
  min-width: 32px;
  height: 32px;
  padding: 0 8px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background-color: #ffffff;
  color: #475569;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.ds-page-btn:hover:not(:disabled) {
  background-color: #f1f5f9;
  color: #0f172a;
}

.ds-page-btn--active {
  background-color: var(--color-navy-500, #2563eb) !important;
  border-color: var(--color-navy-500, #2563eb) !important;
  color: #ffffff !important;
}

.ds-page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>