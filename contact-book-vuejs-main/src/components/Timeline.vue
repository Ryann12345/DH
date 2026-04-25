<script setup>
import { computed } from 'vue'
import { formatRelativeTime, getTimelineTypeLabel, getTimelineTypeIcon, getTimelineTypeColor } from '../utils'

const props = defineProps({
  entries: {
    type: Array,
    default: () => []
  },
  showActions: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['delete', 'edit'])

const getEntryIcon = (type) => {
  return getTimelineTypeIcon(type)
}

const getEntryLabel = (type) => {
  return getTimelineTypeLabel(type)
}

const getEntryColor = (type) => {
  return getTimelineTypeColor(type)
}

const formatTime = (date) => {
  return formatRelativeTime(date)
}

const handleDelete = (entry) => {
  emit('delete', entry)
}

const handleEdit = (entry) => {
  emit('edit', entry)
}
</script>

<template>
  <div class="timeline-container">
    <div v-if="entries.length === 0" class="text-center py-4 text-muted">
      <p class="mb-0">暂无互动记录</p>
    </div>
    
    <div v-else class="timeline">
      <div 
        v-for="entry in entries" 
        :key="entry.id" 
        class="timeline-item"
      >
        <div class="timeline-marker">
          <div 
            class="timeline-icon d-flex align-items-center justify-content-center rounded-circle"
            :style="{ backgroundColor: getEntryColor(entry.type), color: '#fff' }"
          >
            {{ getEntryIcon(entry.type) }}
          </div>
          <div class="timeline-line"></div>
        </div>
        
        <div class="timeline-content card border-0 shadow-sm">
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <div>
                <span 
                  class="badge rounded-pill me-2"
                  :style="{ backgroundColor: getEntryColor(entry.type) }"
                >
                  {{ getEntryLabel(entry.type) }}
                </span>
                <small class="text-muted">{{ formatTime(entry.createdAt) }}</small>
              </div>
              <div v-if="showActions" class="dropdown">
                <button 
                  class="btn btn-sm btn-link text-muted p-0"
                  type="button"
                  data-bs-toggle="dropdown"
                >
                  ⋮
                </button>
                <ul class="dropdown-menu dropdown-menu-end">
                  <li>
                    <button 
                      class="dropdown-item" 
                      type="button"
                      @click="handleEdit(entry)"
                    >
                      编辑
                    </button>
                  </li>
                  <li>
                    <button 
                      class="dropdown-item text-danger" 
                      type="button"
                      @click="handleDelete(entry)"
                    >
                      删除
                    </button>
                  </li>
                </ul>
              </div>
            </div>
            
            <p class="timeline-text mb-0 text-dark" :class="{ 'fw-medium': entry.type === 'note' }">
              {{ entry.content }}
            </p>
            
            <div v-if="entry.relatedData && Object.keys(entry.relatedData).length > 0" class="mt-2">
              <div v-if="entry.relatedData.duration" class="small text-muted">
                通话时长: {{ entry.relatedData.duration }}
              </div>
              <div v-if="entry.relatedData.location" class="small text-muted">
                地点: {{ entry.relatedData.location }}
              </div>
              <div v-if="entry.relatedData.subject" class="small text-muted">
                主题: {{ entry.relatedData.subject }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.timeline-container {
  padding: 1rem 0;
}

.timeline {
  position: relative;
  padding-left: 2rem;
}

.timeline-item {
  position: relative;
  margin-bottom: 1.5rem;
  display: flex;
}

.timeline-marker {
  position: relative;
  flex-shrink: 0;
  margin-right: 1rem;
}

.timeline-icon {
  width: 2.5rem;
  height: 2.5rem;
  font-size: 1rem;
  border: 3px solid #fff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  z-index: 2;
  position: relative;
}

.timeline-line {
  position: absolute;
  left: 50%;
  top: 2.5rem;
  bottom: -1.5rem;
  width: 2px;
  background-color: #dee2e6;
  transform: translateX(-50%);
  z-index: 1;
}

.timeline-item:last-child .timeline-line {
  display: none;
}

.timeline-content {
  flex-grow: 1;
  max-width: calc(100% - 3.5rem);
}

.timeline-text {
  line-height: 1.5;
  word-break: break-word;
}

@media (max-width: 576px) {
  .timeline {
    padding-left: 1rem;
  }
  
  .timeline-icon {
    width: 2rem;
    height: 2rem;
    font-size: 0.875rem;
  }
  
  .timeline-marker {
    margin-right: 0.5rem;
  }
  
  .timeline-content {
    max-width: calc(100% - 2.5rem);
  }
  
  .timeline-content .card-body {
    padding: 0.75rem !important;
  }
}
</style>
