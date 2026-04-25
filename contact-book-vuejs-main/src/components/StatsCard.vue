<script setup>
import { computed } from 'vue'

const props = defineProps({
  icon: {
    type: String,
    default: '📊'
  },
  title: {
    type: String,
    default: '统计数据'
  },
  value: {
    type: [Number, String],
    default: 0
  },
  subtitle: {
    type: String,
    default: ''
  },
  variant: {
    type: String,
    default: 'primary'
  },
  trend: {
    type: Number,
    default: 0
  },
  trendText: {
    type: String,
    default: ''
  },
  compact: {
    type: Boolean,
    default: false
  }
})

const variantClasses = computed(() => {
  const variants = {
    primary: { bg: 'bg-primary', text: 'text-primary', iconBg: 'bg-primary-subtle' },
    secondary: { bg: 'bg-secondary', text: 'text-secondary', iconBg: 'bg-secondary-subtle' },
    success: { bg: 'bg-success', text: 'text-success', iconBg: 'bg-success-subtle' },
    danger: { bg: 'bg-danger', text: 'text-danger', iconBg: 'bg-danger-subtle' },
    warning: { bg: 'bg-warning', text: 'text-warning', iconBg: 'bg-warning-subtle' },
    info: { bg: 'bg-info', text: 'text-info', iconBg: 'bg-info-subtle' },
    light: { bg: 'bg-light', text: 'text-dark', iconBg: 'bg-light' },
    dark: { bg: 'bg-dark', text: 'text-white', iconBg: 'bg-dark-subtle' }
  }
  return variants[props.variant] || variants['primary']
})

const trendIcon = computed(() => {
  if (props.trend > 0) return '↑'
  if (props.trend < 0) return '↓'
  return ''
})

const trendColor = computed(() => {
  if (props.trend > 0) return 'text-success'
  if (props.trend < 0) return 'text-danger'
  return 'text-muted'
})
</script>

<template>
  <div 
    class="stats-card card border-0 shadow-sm"
    :class="{ 'stats-card-compact': compact }"
  >
    <div class="card-body" :class="compact ? 'p-2' : 'p-4'">
      <div class="d-flex justify-content-between align-items-center" :class="{ 'align-items-start': !compact }">
        <div class="flex-grow-1">
          <p 
            class="stats-card-title text-muted mb-0 small text-uppercase fw-bold"
            :class="{ 'mb-1': !compact }"
          >
            {{ title }}
          </p>
          <h3 
            class="stats-card-value mb-0 fw-bold" 
            :class="[
              variantClasses.text,
              compact ? 'h5 mb-0' : 'display-6'
            ]"
          >
            {{ value }}
          </h3>
          <p v-if="subtitle && !compact" class="stats-card-subtitle text-muted small mt-1 mb-0">
            {{ subtitle }}
          </p>
          <div v-if="(trend !== 0 || trendText) && !compact" class="d-flex align-items-center mt-2">
            <span :class="trendColor" class="small fw-medium me-1">
              {{ trendIcon }} {{ Math.abs(trend) }}%
            </span>
            <span v-if="trendText" class="text-muted small">
              {{ trendText }}
            </span>
          </div>
        </div>
        <div 
          class="stats-card-icon d-flex align-items-center justify-content-center rounded-circle"
          :class="variantClasses.iconBg"
          :style="compact 
            ? 'width: 28px; height: 28px; font-size: 0.875rem;' 
            : 'width: 50px; height: 50px; font-size: 1.5rem;'"
        >
          {{ icon }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stats-card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stats-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.1) !important;
}

.stats-card-title {
  letter-spacing: 0.05em;
}

.stats-card-value {
  line-height: 1.2;
}

@media (max-width: 768px) {
  .stats-card .card-body {
    padding: 1rem;
  }
  
  .stats-card-value {
    font-size: 1.75rem;
  }
  
  .stats-card-icon {
    width: 40px !important;
    height: 40px !important;
    font-size: 1.25rem !important;
  }
}
</style>
