<template>
  <div v-if="modelValue" class="ds-modal-backdrop" @click.self="$emit('update:modelValue', false)">
    <DsCard variant="elevated" class="ds-modal-card">
      <div class="ds-modal-header">
        <div>
          <h3 class="ds-modal-title">{{ title }}</h3>
          <p v-if="subtitle" class="ds-modal-subtitle">{{ subtitle }}</p>
        </div>
        <button
          type="button"
          class="ds-modal-close"
          @click="$emit('update:modelValue', false)"
        >
          <!-- Sengaja di kosongin, harusnya X disini -->
        </button>
      </div>

      <div class="ds-modal-body">
        <slot />
      </div>
    </DsCard>
  </div>
</template>

<script setup>
import DsCard from './DsCard.vue'

defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' }
})

defineEmits(['update:modelValue'])
</script>

<style scoped>
.ds-modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 50;
}

.ds-modal-card {
  width: 100%;
  max-width: 500px;
  max-height: 92vh;
  overflow-y: auto;
  background-color: var(--color-surface, #ffffff);
  border-radius: 16px !important;
  padding: 0 !important;
  box-sizing: border-box;
}

.ds-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 20px 24px 16px 24px;
  border-bottom: 1px solid #f1f5f9;
}

.ds-modal-title {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
}

.ds-modal-subtitle {
  margin: 4px 0 0 0;
  font-size: 0.8rem;
  color: #64748b;
}

.ds-modal-close {
  background: none;
  border: none;
  color: var(--color-danger-500, #ef4444);
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  padding: 4px 8px;
}

.ds-modal-body {
  padding: 20px 24px 24px 24px;
}

.ds-modal-body :deep(input),
.ds-modal-body :deep(select) {
  width: 100%;
  box-sizing: border-box;
}
</style>