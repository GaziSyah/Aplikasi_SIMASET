<template>
  <DsCard variant="outlined" class="stat-card">
    <div class="stat-top">
      <span class="stat-label">{{ label }}</span>
      <span :class="['stat-icon', `stat-icon--${variant}`]"></span>
    </div>
    <div class="stat-value">{{ value }}</div>
    <span v-if="desc" class="stat-desc">{{ desc }}</span>
  </DsCard>
</template>

<script setup>
import DsCard from './DsCard.vue'

defineProps({
  label: {
    type: String,
    required: true
  },
  value: {
    type: [Number, String],
    required: true
  },
  desc: {
    type: String,
    default: ''
  },
  variant: {
    type: String,
    default: 'blue',
    validator: (val) => ['blue', 'green', 'yellow', 'red'].includes(val)
  }
})
</script>

<style scoped>
.stat-card {
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.stat-label {
  font-size: 0.85rem;
  font-weight: 500;
  color: #64748b;
}

.stat-icon {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: inline-block;
  flex-shrink: 0;
}

.stat-icon--blue {
  background-color: #eff6ff;
}

.stat-icon--green {
  background-color: #dcfce7;
}

.stat-icon--yellow {
  background-color: #fef3c7;
}

.stat-icon--red {
  background-color: #fee2e2;
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.15;
}

.stat-desc {
  font-size: 0.76rem;
  color: #94a3b8;
}

@media (max-width: 640px) {
  .stat-card {
    padding: 12px 14px;
    gap: 4px;
  }

  .stat-label {
    font-size: 0.76rem;
  }

  .stat-icon {
    width: 20px;
    height: 20px;
    border-radius: 5px;
  }

  .stat-value {
    font-size: 1.35rem;
  }

  .stat-desc {
    font-size: 0.68rem;
  }
}
</style>