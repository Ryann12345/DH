<script setup>
import { computed } from 'vue'

const props = defineProps({
  icon: {
    type: String,
    default: '📭'
  },
  title: {
    type: String,
    default: '暂无数据'
  },
  description: {
    type: String,
    default: '添加一些数据来开始使用吧'
  },
  actionText: {
    type: String,
    default: ''
  },
  actionIcon: {
    type: String,
    default: ''
  },
  size: {
    type: String,
    default: 'md'
  }
})

const emit = defineEmits(['action'])

const sizeClasses = computed(() => {
  const sizes = {
    sm: { icon: '2rem', title: '1rem', description: '0.875rem', padding: '1.5rem' },
    md: { icon: '3rem', title: '1.25rem', description: '1rem', padding: '2rem' },
    lg: { icon: '4rem', title: '1.5rem', description: '1.125rem', padding: '3rem' }
  }
  return sizes[props.size] || sizes['md']
})

const handleAction = () => {
  emit('action')
}
</script>

<template>
  <div class="empty-state d-flex flex-column align-items-center justify-content-center text-center p-5">
    <div class="empty-state-icon mb-3" :style="{ fontSize: sizeClasses.icon }">
      {{ icon }}
    </div>
    <h3 class="empty-state-title mb-2 fw-bold text-muted" :style="{ fontSize: sizeClasses.title }">
      {{ title }}
    </h3>
    <p class="empty-state-description text-muted mb-4" :style="{ fontSize: sizeClasses.description }">
      {{ description }}
    </p>
    <button 
      v-if="actionText" 
      class="btn btn-primary"
      @click="handleAction"
    >
      <span v-if="actionIcon" class="me-1">{{ actionIcon }}</span>
      {{ actionText }}
    </button>
  </div>
</template>

<style scoped>
.empty-state {
  min-height: 200px;
  background-color: #f8f9fa;
  border-radius: 0.5rem;
  border: 2px dashed #dee2e6;
}

.empty-state-icon {
  opacity: 0.6;
}

.empty-state-title {
  color: #6c757d;
}

.empty-state-description {
  max-width: 300px;
  line-height: 1.5;
}

@media (max-width: 576px) {
  .empty-state {
    padding: 1.5rem;
    min-height: 150px;
  }
}
</style>
