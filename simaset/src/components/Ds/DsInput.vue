<template>
  <div class="ds-field">
    <label v-if="label" class="ds-label">{{ label }}</label>
    <input
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :min="min"
      :max="max"
      :list="list"
      autocomplete="off"
      class="ds-input"
      @input="$emit('update:modelValue', $event.target.value)"
    />
  </div>
</template>

<script setup>
defineProps({
  modelValue: [String, Number],
  label: String,
  type: {
    type: String,
    default: 'text'
  },
  placeholder: String,
  disabled: Boolean,
  readonly: Boolean,
  min: String,
  max: String,
  list: String
})

defineEmits(['update:modelValue'])
</script>

<style scoped>
.ds-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ds-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: #334155;
}

.ds-input {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.875rem;
  font-family: inherit;
  color: #0f172a;
  background-color: #ffffff;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.ds-input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.ds-input:disabled,
.ds-input:readonly {
  background-color: #f8fafc;
  color: #64748b;
  cursor: not-allowed;
}

.ds-input[type='date'] {
  color-scheme: light;
}

.ds-input[type='date']:not(:disabled)::-webkit-calendar-picker-indicator {
  opacity: 1;
  display: block;
  cursor: pointer;
}

.ds-input[type='date']:disabled::-webkit-calendar-picker-indicator {
  display: none;
}
</style>