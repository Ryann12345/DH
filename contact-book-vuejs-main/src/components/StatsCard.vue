<script setup>
import { computed, h } from 'vue'

const props = defineProps({
  icon: {
    type: String,
    default: 'users'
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

const icons = {
  users: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  star: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  clock: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  phone: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  mail: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
  briefcase: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
  tag: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2 2 0 0 0 2.828 0l6.586-6.586a2 2 0 0 0 0-2.828z"/><circle cx="9" cy="9" r="2"/></svg>`,
  folder: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>`,
  heart: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  calendar: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>`
}

const variantClasses = computed(() => {
  const variants = {
    primary: { 
      bg: '#eff6ff', 
      text: '#3b82f6', 
      border: '#bfdbfe',
      iconBg: '#dbeafe'
    },
    success: { 
      bg: '#ecfdf5', 
      text: '#10b981', 
      border: '#a7f3d0',
      iconBg: '#d1fae5'
    },
    warning: { 
      bg: '#fffbeb', 
      text: '#f59e0b', 
      border: '#fde68a',
      iconBg: '#fef3c7'
    },
    danger: { 
      bg: '#fef2f2', 
      text: '#ef4444', 
      border: '#fecaca',
      iconBg: '#fee2e2'
    },
    info: { 
      bg: '#ecfeff', 
      text: '#06b6d4', 
      border: '#cffafe',
      iconBg: '#cffafe'
    },
    secondary: { 
      bg: '#f9fafb', 
      text: '#4b5563', 
      border: '#e5e7eb',
      iconBg: '#f3f4f6'
    }
  }
  return variants[props.variant] || variants['primary']
})

const iconSvg = computed(() => {
  return icons[props.icon] || icons['users']
})

const trendIcon = computed(() => {
  if (props.trend > 0) return '↑'
  if (props.trend < 0) return '↓'
  return ''
})

const trendColor = computed(() => {
  if (props.trend > 0) return '#10b981'
  if (props.trend < 0) return '#ef4444'
  return '#6b7280'
})
</script>

<template>
  <div 
    class="stats-card"
    :class="{ 'stats-card-compact': compact }"
    :style="{
      backgroundColor: variantClasses.bg,
      border: `1px solid ${variantClasses.border}`,
      borderRadius: '8px'
    }"
  >
    <div 
      class="stats-card-icon"
      :style="{
        backgroundColor: variantClasses.iconBg,
        color: variantClasses.text,
        borderRadius: '6px'
      }"
      v-html="iconSvg"
    />
    <div class="stats-card-content">
      <span 
        class="stats-card-title"
        :style="{ color: '#6b7280' }"
      >
        {{ title }}
      </span>
      <span 
        class="stats-card-value"
        :style="{ color: variantClasses.text }"
      >
        {{ value }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.stats-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  transition: all 0.15s ease;
}

.stats-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.stats-card-compact {
  padding: 8px 12px;
  gap: 8px;
}

.stats-card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
}

.stats-card-compact .stats-card-icon {
  width: 28px;
  height: 28px;
}

.stats-card-icon svg {
  width: 16px;
  height: 16px;
}

.stats-card-compact .stats-card-icon svg {
  width: 14px;
  height: 14px;
}

.stats-card-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.stats-card-title {
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stats-card-compact .stats-card-title {
  font-size: 10px;
}

.stats-card-value {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stats-card-compact .stats-card-value {
  font-size: 16px;
}

@media (max-width: 768px) {
  .stats-card {
    padding: 10px 12px;
    gap: 10px;
  }
  
  .stats-card-icon {
    width: 32px;
    height: 32px;
  }
  
  .stats-card-icon svg {
    width: 14px;
    height: 14px;
  }
  
  .stats-card-value {
    font-size: 18px;
  }
}
</style>
