<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: '确认'
  },
  message: {
    type: String,
    default: '确定要执行此操作吗？'
  },
  confirmText: {
    type: String,
    default: '确定'
  },
  cancelText: {
    type: String,
    default: '取消'
  },
  confirmVariant: {
    type: String,
    default: 'primary'
  },
  cancelVariant: {
    type: String,
    default: 'secondary'
  },
  size: {
    type: String,
    default: 'md'
  }
})

const emit = defineEmits(['confirm', 'cancel', 'close'])

const isVisible = ref(props.show)

watch(() => props.show, (newVal) => {
  isVisible.value = newVal
})

const sizeClasses = computed(() => {
  const sizes = {
    sm: 'modal-sm',
    md: '',
    lg: 'modal-lg',
    xl: 'modal-xl'
  }
  return sizes[props.size] || ''
})

const confirmButtonClass = computed(() => {
  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    success: 'btn-success',
    danger: 'btn-danger',
    warning: 'btn-warning',
    info: 'btn-info',
    light: 'btn-light',
    dark: 'btn-dark'
  }
  return variants[props.confirmVariant] || 'btn-primary'
})

const cancelButtonClass = computed(() => {
  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    success: 'btn-success',
    danger: 'btn-danger',
    warning: 'btn-warning',
    info: 'btn-info',
    light: 'btn-light',
    dark: 'btn-dark'
  }
  return variants[props.cancelVariant] || 'btn-secondary'
})

const handleConfirm = () => {
  emit('confirm')
  isVisible.value = false
}

const handleCancel = () => {
  emit('cancel')
  isVisible.value = false
}

const handleClose = () => {
  emit('close')
  isVisible.value = false
}

const handleBackdropClick = (event) => {
  if (event.target === event.currentTarget) {
    handleClose()
  }
}
</script>

<template>
  <Teleport to="body">
    <div 
      v-if="isVisible" 
      class="modal fade show" 
      :class="{ 'd-block': isVisible }"
      tabindex="-1"
      style="display: block; background-color: rgba(0,0,0,0.5);"
      @click="handleBackdropClick"
    >
      <div class="modal-dialog modal-dialog-centered" :class="sizeClasses">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">{{ title }}</h5>
            <button type="button" class="btn-close" @click="handleClose"></button>
          </div>
          <div class="modal-body">
            <p>{{ message }}</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" :class="cancelButtonClass" @click="handleCancel">
              {{ cancelText }}
            </button>
            <button type="button" class="btn" :class="confirmButtonClass" @click="handleConfirm">
              {{ confirmText }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal {
  z-index: 1050;
}

.modal-dialog {
  margin: 1.75rem auto;
}

.modal-content {
  border: none;
  border-radius: 0.5rem;
  box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15);
}

.modal-header {
  border-bottom: 1px solid #e9ecef;
  padding: 1rem;
}

.modal-body {
  padding: 1rem;
}

.modal-footer {
  border-top: 1px solid #e9ecef;
  padding: 0.75rem 1rem;
}

@media (max-width: 576px) {
  .modal-dialog {
    margin: 0.5rem;
  }
  
  .modal-sm {
    max-width: 100%;
  }
}
</style>
