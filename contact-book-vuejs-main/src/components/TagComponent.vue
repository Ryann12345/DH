<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: {
    type: String,
    default: ''
  },
  color: {
    type: String,
    default: '#6c757d'
  },
  size: {
    type: String,
    default: 'md'
  },
  removable: {
    type: Boolean,
    default: false
  },
  selected: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['remove', 'click'])

const sizeClasses = computed(() => {
  const sizes = {
    sm: 'badge-sm',
    md: '',
    lg: 'badge-lg'
  }
  return sizes[props.size] || ''
})

const tagStyle = computed(() => {
  if (props.selected) {
    return {
      backgroundColor: props.color,
      color: '#fff',
      borderColor: props.color
    }
  }
  return {
    backgroundColor: `${props.color}20`,
    color: props.color,
    borderColor: props.color
  }
})

const handleRemove = (event) => {
  event.stopPropagation()
  emit('remove')
}

const handleClick = () => {
  emit('click')
}
</script>

<template>
  <span 
    class="badge rounded-pill d-inline-flex align-items-center border"
    :class="[sizeClasses, { 'cursor-pointer': $attrs.onClick }]"
    :style="tagStyle"
    @click="handleClick"
  >
    <span class="tag-name">{{ name }}</span>
    <button 
      v-if="removable" 
      type="button" 
      class="btn-close ms-1"
      style="font-size: 0.6em; filter: brightness(0) invert(1);"
      @click="handleRemove"
    ></button>
  </span>
</template>

<style scoped>
.badge {
  padding: 0.35em 0.65em;
  font-size: 0.875em;
  font-weight: 500;
  line-height: 1.2;
  border-width: 1px;
  border-style: solid;
  transition: all 0.2s ease;
}

.badge-sm {
  padding: 0.25em 0.5em;
  font-size: 0.75em;
}

.badge-lg {
  padding: 0.5em 0.8em;
  font-size: 1em;
}

.cursor-pointer {
  cursor: pointer;
}

.badge:hover {
  opacity: 0.9;
}
</style>
