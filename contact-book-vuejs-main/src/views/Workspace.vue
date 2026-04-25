<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useContactStore } from '../store'
import { 
  formatRelativeTime, 
  getRelationshipScoreLabel, 
  getRelationshipScoreColor,
  getTimelineTypeLabel,
  getTimelineTypeIcon
} from '../utils'
import { validateContactForm, validateTimelineForm } from '../utils/validation'
import StatsCard from '../components/StatsCard.vue'
import TagComponent from '../components/TagComponent.vue'
import Timeline from '../components/Timeline.vue'
import EmptyState from '../components/EmptyState.vue'
import ConfirmModal from '../components/ConfirmModal.vue'

const {
  contacts,
  groups,
  tags,
  trash,
  createContact,
  updateContact,
  deleteContact,
  getContactById,
  createGroup,
  updateGroup,
  deleteGroup,
  createTag,
  updateTag,
  deleteTag,
  createTimelineEntry,
  getTimelinesByContact,
  deleteTimelineEntry,
  restoreFromTrash,
  emptyTrash,
  getStatistics,
  batchDeleteContacts,
  batchChangeGroup,
  exportContactsToCSV,
  importContactsFromCSV,
  checkDuplicateContacts,
  mergeContacts
} = useContactStore()

const selectedGroupId = ref(1)
const selectedContactId = ref(null)
const searchQuery = ref('')
const showNewContactModal = ref(false)
const showEditContactModal = ref(false)
const showNewGroupModal = ref(false)
const showNewTagModal = ref(false)
const showNewTimelineModal = ref(false)
const showDuplicatesModal = ref(false)
const showTrashModal = ref(false)
const showDeleteConfirmModal = ref(false)
const showBatchDeleteConfirmModal = ref(false)
const showBatchGroupModal = ref(false)

const selectedContactIds = ref([])
const selectAll = ref(false)

const statistics = ref(getStatistics())

const newContactForm = ref({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  company: '',
  position: '',
  address: '',
  birthday: '',
  notes: '',
  tags: [],
  groups: [],
  isFavorite: false,
  relationshipScore: 5
})

const newGroupForm = ref({
  name: '',
  color: '#6c757d'
})

const newTagForm = ref({
  name: '',
  color: '#6c757d'
})

const newTimelineForm = ref({
  type: 'note',
  content: '',
  relatedData: {}
})

const formErrors = ref({})
const timelineFormErrors = ref({})

const duplicates = ref([])
const duplicatePrimaryId = ref(null)

const mobileView = ref('list')
const isMobile = ref(false)

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

function checkMobile() {
  isMobile.value = window.innerWidth < 768
}

watch([contacts, groups, tags, trash], () => {
  statistics.value = getStatistics()
}, { deep: true })

watch(selectedGroupId, () => {
  selectedContactId.value = null
  selectedContactIds.value = []
  selectAll.value = false
})

const filteredContacts = computed(() => {
  let result = [...contacts.value]
  
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase().trim()
    result = result.filter(contact => {
      const fullName = `${contact.firstName} ${contact.lastName}`.toLowerCase()
      return fullName.includes(query) ||
             contact.email.toLowerCase().includes(query) ||
             contact.phone.includes(query) ||
             contact.company.toLowerCase().includes(query)
    })
  }
  
  if (selectedGroupId.value !== 1) {
    result = result.filter(contact => 
      contact.groups.includes(selectedGroupId.value)
    )
  }
  
  result.sort((a, b) => {
    const nameA = `${a.lastName} ${a.firstName}`.toLowerCase()
    const nameB = `${b.lastName} ${b.firstName}`.toLowerCase()
    return nameA.localeCompare(nameB)
  })
  
  return result
})

const selectedContact = computed(() => {
  if (!selectedContactId.value) return null
  return getContactById(selectedContactId.value)
})

const selectedContactTimelines = computed(() => {
  if (!selectedContactId.value) return []
  return getTimelinesByContact(selectedContactId.value)
})

const contactGroups = computed(() => {
  if (!selectedContact.value) return []
  return groups.value.filter(g => selectedContact.value.groups.includes(g.id))
})

const contactTags = computed(() => {
  if (!selectedContact.value) return []
  return tags.value.filter(t => selectedContact.value.tags.includes(t.id))
})

function selectContact(contactId) {
  selectedContactId.value = contactId
  if (isMobile.value) {
    mobileView.value = 'detail'
  }
}

function toggleContactSelection(contactId) {
  const index = selectedContactIds.value.indexOf(contactId)
  if (index === -1) {
    selectedContactIds.value.push(contactId)
    if (!selectedContactId.value) {
      selectedContactId.value = contactId
      if (isMobile.value) {
        mobileView.value = 'detail'
      }
    }
  } else {
    selectedContactIds.value.splice(index, 1)
    if (selectedContactId.value === contactId) {
      if (selectedContactIds.value.length > 0) {
        selectedContactId.value = selectedContactIds.value[0]
      } else {
        selectedContactId.value = null
        if (isMobile.value) {
          mobileView.value = 'list'
        }
      }
    }
  }
  selectAll.value = selectedContactIds.value.length === filteredContacts.value.length &&
                     filteredContacts.value.length > 0
}

function toggleSelectAll() {
  if (selectAll.value) {
    selectedContactIds.value = filteredContacts.value.map(c => c.id)
  } else {
    selectedContactIds.value = []
    selectedContactId.value = null
    if (isMobile.value) {
      mobileView.value = 'list'
    }
  }
  
  if (selectedContactIds.value.length > 0 && !selectedContactId.value) {
    selectedContactId.value = selectedContactIds.value[0]
    if (isMobile.value) {
      mobileView.value = 'detail'
    }
  }
}

function openNewContactModal() {
  newContactForm.value = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    position: '',
    address: '',
    birthday: '',
    notes: '',
    tags: [],
    groups: selectedGroupId.value !== 1 ? [selectedGroupId.value] : [],
    isFavorite: false,
    relationshipScore: 5
  }
  formErrors.value = {}
  showNewContactModal.value = true
}

function openEditContactModal() {
  if (!selectedContact.value) return
  newContactForm.value = {
    firstName: selectedContact.value.firstName,
    lastName: selectedContact.value.lastName,
    email: selectedContact.value.email,
    phone: selectedContact.value.phone,
    company: selectedContact.value.company,
    position: selectedContact.value.position,
    address: selectedContact.value.address,
    birthday: selectedContact.value.birthday,
    notes: selectedContact.value.notes,
    tags: [...selectedContact.value.tags],
    groups: [...selectedContact.value.groups],
    isFavorite: selectedContact.value.isFavorite,
    relationshipScore: selectedContact.value.relationshipScore
  }
  formErrors.value = {}
  showEditContactModal.value = true
}

function saveNewContact() {
  const validation = validateContactForm(newContactForm.value)
  if (!validation.isValid) {
    formErrors.value = validation.errors
    return
  }
  
  createContact(newContactForm.value)
  showNewContactModal.value = false
}

function saveEditContact() {
  if (!selectedContactId.value) return
  
  const validation = validateContactForm(newContactForm.value)
  if (!validation.isValid) {
    formErrors.value = validation.errors
    return
  }
  
  updateContact(selectedContactId.value, newContactForm.value)
  showEditContactModal.value = false
}

function toggleFavorite() {
  if (!selectedContact.value) return
  updateContact(selectedContact.value.id, {
    isFavorite: !selectedContact.value.isFavorite
  })
}

function confirmDeleteContact() {
  showDeleteConfirmModal.value = true
}

function handleDeleteContact() {
  if (!selectedContactId.value) return
  deleteContact(selectedContactId.value)
  selectedContactId.value = null
  showDeleteConfirmModal.value = false
  if (isMobile.value) {
    mobileView.value = 'list'
  }
}

function openDuplicatesModal() {
  duplicates.value = checkDuplicateContacts()
  duplicatePrimaryId.value = null
  showDuplicatesModal.value = true
}

function setDuplicatePrimary(contactId) {
  duplicatePrimaryId.value = contactId
}

function handleMergeDuplicates() {
  if (!duplicatePrimaryId.value || duplicates.value.length === 0) return
  
  const duplicateGroup = duplicates.value[0]
  const secondaryIds = duplicateGroup.items
    .filter(c => c.id !== duplicatePrimaryId.value)
    .map(c => c.id)
  
  if (secondaryIds.length > 0) {
    mergeContacts(duplicatePrimaryId.value, secondaryIds)
    duplicates.value = checkDuplicateContacts()
    duplicatePrimaryId.value = null
  }
}

function openTrashModal() {
  showTrashModal.value = true
}

function handleRestore(trashItem) {
  restoreFromTrash(trashItem.id)
}

function handleEmptyTrash() {
  emptyTrash()
}

function openBatchDeleteConfirmModal() {
  if (selectedContactIds.value.length === 0) return
  showBatchDeleteConfirmModal.value = true
}

function handleBatchDelete() {
  if (selectedContactIds.value.length === 0) return
  batchDeleteContacts(selectedContactIds.value)
  selectedContactIds.value = []
  selectAll.value = false
  showBatchDeleteConfirmModal.value = false
}

function openBatchGroupModal() {
  if (selectedContactIds.value.length === 0) return
  showBatchGroupModal.value = true
}

const batchGroupTargetId = ref(null)
const batchGroupRemoveFrom = ref(false)

function handleBatchChangeGroup() {
  if (selectedContactIds.value.length === 0) return
  
  if (batchGroupRemoveFrom.value && selectedGroupId.value !== 1) {
    batchChangeGroup(selectedContactIds.value, selectedGroupId.value, batchGroupTargetId.value)
  } else if (batchGroupTargetId.value) {
    batchChangeGroup(selectedContactIds.value, null, batchGroupTargetId.value)
  }
  
  selectedContactIds.value = []
  selectAll.value = false
  showBatchGroupModal.value = false
}

function openNewTimelineModal() {
  if (!selectedContactId.value) return
  newTimelineForm.value = {
    type: 'note',
    content: '',
    relatedData: {}
  }
  timelineFormErrors.value = {}
  showNewTimelineModal.value = true
}

function saveNewTimeline() {
  if (!selectedContactId.value) return
  
  const validation = validateTimelineForm(newTimelineForm.value)
  if (!validation.isValid) {
    timelineFormErrors.value = validation.errors
    return
  }
  
  createTimelineEntry(
    selectedContactId.value,
    newTimelineForm.value.type,
    newTimelineForm.value.content,
    newTimelineForm.value.relatedData
  )
  showNewTimelineModal.value = false
}

function handleDeleteTimeline(entry) {
  deleteTimelineEntry(entry.id)
}

function handleExportCSV() {
  const ids = selectedContactIds.value.length > 0 ? selectedContactIds.value : null
  exportContactsToCSV(ids)
}

const csvFileInput = ref(null)

function triggerCSVImport() {
  csvFileInput.value?.click()
}

function handleCSVImport(event) {
  const file = event.target.files?.[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    const content = e.target?.result
    if (typeof content === 'string') {
      const result = importContactsFromCSV(content)
      if (!result.success && result.errors.length > 0) {
        alert(`导入失败: ${result.errors[0]}`)
      } else {
        alert(`成功导入 ${result.count} 个联系人`)
      }
    }
  }
  reader.readAsText(file)
  
  if (csvFileInput.value) {
    csvFileInput.value.value = ''
  }
}

function goBackToList() {
  mobileView.value = 'list'
}

function openNewGroupModal() {
  newGroupForm.value = {
    name: '',
    color: '#6c757d'
  }
  showNewGroupModal.value = true
}

function saveNewGroup() {
  if (!newGroupForm.value.name.trim()) return
  createGroup(newGroupForm.value.name, newGroupForm.value.color)
  showNewGroupModal.value = false
}

function openNewTagModal() {
  newTagForm.value = {
    name: '',
    color: '#6c757d'
  }
  showNewTagModal.value = true
}

function saveNewTag() {
  if (!newTagForm.value.name.trim()) return
  createTag(newTagForm.value.name, newTagForm.value.color)
  showNewTagModal.value = false
}

function getGroupContactCount(groupId) {
  if (groupId === 1) return contacts.value.length
  return contacts.value.filter(c => c.groups.includes(groupId)).length
}

function toggleTagInForm(tagId) {
  const index = newContactForm.value.tags.indexOf(tagId)
  if (index === -1) {
    newContactForm.value.tags.push(tagId)
  } else {
    newContactForm.value.tags.splice(index, 1)
  }
}

function toggleGroupInForm(groupId) {
  if (groups.value.find(g => g.id === groupId)?.system) return
  const index = newContactForm.value.groups.indexOf(groupId)
  if (index === -1) {
    newContactForm.value.groups.push(groupId)
  } else {
    newContactForm.value.groups.splice(index, 1)
  }
}

function getInitials(firstName, lastName) {
  return ((firstName || '')[0] || '') + ((lastName || '')[0] || '')
}
</script>

<template>
  <div class="crm-workspace">
    <header class="crm-header">
      <div class="crm-header-left">
        <div class="crm-logo">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          <span class="crm-logo-text">CRM 联系人管理</span>
        </div>
      </div>
      
      <div class="crm-header-center">
        <div class="crm-search">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.3-4.3"/>
          </svg>
          <input 
            type="text" 
            class="crm-search-input" 
            placeholder="搜索联系人..."
            v-model="searchQuery"
          />
        </div>
      </div>
      
      <div class="crm-header-right">
        <button 
          class="crm-btn crm-btn-primary"
          @click="openNewContactModal"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12h14"/>
            <path d="M12 5v14"/>
          </svg>
          新建联系人
        </button>
      </div>
    </header>

    <main class="crm-main">
      <aside 
        class="crm-sidebar"
        :class="{ 'crm-sidebar-hidden': isMobile && mobileView !== 'list' }"
      >
        <div class="crm-sidebar-content">
          <div class="crm-stats-section">
            <StatsCard 
              icon="users" 
              title="总联系人" 
              :value="statistics.totalContacts" 
              variant="primary"
              :compact="true"
            />
            <div class="crm-stats-row">
              <StatsCard 
                icon="star" 
                title="收藏" 
                :value="statistics.favoriteContacts" 
                variant="warning"
                :compact="true"
              />
              <StatsCard 
                icon="clock" 
                title="近期联系" 
                :value="statistics.recentContacts" 
                variant="success"
                :compact="true"
              />
            </div>
          </div>

          <div class="crm-section">
            <div class="crm-section-header">
              <span class="crm-section-title">分组</span>
              <button 
                class="crm-btn-icon"
                @click="openNewGroupModal"
                title="添加分组"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14"/>
                  <path d="M12 5v14"/>
                </svg>
              </button>
            </div>
            <div class="crm-group-list">
              <button 
                v-for="group in groups" 
                :key="group.id"
                class="crm-group-item"
                :class="{ 'crm-group-item-active': selectedGroupId === group.id }"
                @click="selectedGroupId = group.id"
              >
                <span class="crm-group-indicator" :style="{ backgroundColor: group.color }"></span>
                <span class="crm-group-name">{{ group.name }}</span>
                <span class="crm-group-count">{{ getGroupContactCount(group.id) }}</span>
              </button>
            </div>
          </div>

          <div class="crm-section">
            <div class="crm-section-header">
              <span class="crm-section-title">标签</span>
              <button 
                class="crm-btn-icon"
                @click="openNewTagModal"
                title="添加标签"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14"/>
                  <path d="M12 5v14"/>
                </svg>
              </button>
            </div>
            <div class="crm-tags-container">
              <TagComponent 
                v-for="tag in tags" 
                :key="tag.id"
                :name="tag.name"
                :color="tag.color"
                size="sm"
              />
            </div>
          </div>

          <div class="crm-actions">
            <button 
              class="crm-btn crm-btn-ghost"
              @click="openDuplicatesModal"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.3-4.3"/>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                <line x1="12" x2="12.01" y1="15" y2="15"/>
              </svg>
              检测重复
            </button>
            <button 
              class="crm-btn crm-btn-ghost"
              @click="openTrashModal"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18"/>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                <line x1="10" x2="10" y1="11" y2="17"/>
                <line x1="14" x2="14" y1="11" y2="17"/>
              </svg>
              回收站 ({{ trash.length }})
            </button>
            <button 
              class="crm-btn crm-btn-ghost"
              @click="triggerCSVImport"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" x2="12" y1="3" y2="15"/>
              </svg>
              导入 CSV
            </button>
            <button 
              class="crm-btn crm-btn-ghost"
              @click="handleExportCSV"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" x2="12" y1="15" y2="3"/>
              </svg>
              导出 CSV
            </button>
          </div>
        </div>
      </aside>

      <div 
        class="crm-list-panel"
        :class="{ 
          'crm-list-panel-hidden': isMobile && mobileView === 'detail',
          'crm-list-panel-shown': isMobile && mobileView === 'list'
        }"
      >
        <div class="crm-list-header">
          <div class="crm-list-title">
            <span class="crm-list-count">{{ filteredContacts.length }} 个联系人</span>
            <span v-if="selectedContactIds.length > 0" class="crm-selected-count">
              已选 {{ selectedContactIds.length }}
            </span>
          </div>
          
          <div class="crm-list-actions">
            <div 
              v-if="filteredContacts.length > 0" 
              class="crm-checkbox-label"
            >
              <input 
                type="checkbox" 
                class="crm-checkbox"
                :checked="selectAll"
                @change="toggleSelectAll"
              />
              <span>全选</span>
            </div>
            
            <template v-if="selectedContactIds.length > 0">
              <button 
                class="crm-btn crm-btn-sm crm-btn-danger-outline"
                @click="openBatchDeleteConfirmModal"
              >
                删除
              </button>
              <button 
                class="crm-btn crm-btn-sm crm-btn-primary-outline"
                @click="openBatchGroupModal"
              >
                改分组
              </button>
            </template>
          </div>
        </div>

        <div class="crm-list-content">
          <EmptyState 
            v-if="filteredContacts.length === 0"
            icon="📭"
            title="暂无联系人"
            description="点击上方按钮添加第一个联系人"
            action-text="新建联系人"
            @action="openNewContactModal"
          />
          
          <div v-else class="crm-contact-list">
            <div 
              v-for="contact in filteredContacts" 
              :key="contact.id"
              class="crm-contact-item"
              :class="{ 'crm-contact-item-active': selectedContactId === contact.id }"
              @click="selectContact(contact.id)"
            >
              <div class="crm-contact-checkbox" @click.stop>
                <input 
                  type="checkbox" 
                  class="crm-checkbox"
                  :checked="selectedContactIds.includes(contact.id)"
                  @change="toggleContactSelection(contact.id)"
                />
              </div>
              
              <div class="crm-contact-avatar">
                <span class="crm-contact-initials">
                  {{ getInitials(contact.firstName, contact.lastName) }}
                </span>
              </div>
              
              <div class="crm-contact-info">
                <div class="crm-contact-name-row">
                  <span class="crm-contact-name">
                    {{ contact.firstName }} {{ contact.lastName }}
                  </span>
                  <span v-if="contact.isFavorite" class="crm-contact-favorite">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                    </svg>
                  </span>
                  <span 
                    v-if="contact.relationshipScore"
                    class="crm-contact-score"
                    :style="{ 
                      backgroundColor: getRelationshipScoreColor(contact.relationshipScore) + '20',
                      color: getRelationshipScoreColor(contact.relationshipScore)
                    }"
                  >
                    {{ getRelationshipScoreLabel(contact.relationshipScore) }}
                  </span>
                </div>
                
                <div class="crm-contact-details">
                  <div v-if="contact.phone" class="crm-contact-detail-item">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                    <span class="text-truncate">{{ contact.phone }}</span>
                  </div>
                  <div v-if="contact.email" class="crm-contact-detail-item">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect width="20" height="16" x="2" y="4" rx="2"/>
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                    </svg>
                    <span class="text-truncate">{{ contact.email }}</span>
                  </div>
                  <div v-if="contact.company" class="crm-contact-detail-item">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <rect width="20" height="14" x="2" y="7" rx="2" ry="2"/>
                      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                    </svg>
                    <span class="text-truncate">{{ contact.company }}</span>
                  </div>
                </div>
                
                <div v-if="contact.tags.length > 0" class="crm-contact-tags">
                  <TagComponent 
                    v-for="tagId in contact.tags" 
                    :key="tagId"
                    :name="tags.find(t => t.id === tagId)?.name || ''"
                    :color="tags.find(t => t.id === tagId)?.color || '#6c757d'"
                    size="xs"
                  />
                </div>
                
                <div v-if="contact.lastContacted" class="crm-contact-last-contact">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                  {{ formatRelativeTime(contact.lastContacted) }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div 
        class="crm-detail-panel"
        :class="{ 
          'crm-detail-panel-hidden': isMobile && mobileView === 'list',
          'crm-detail-panel-shown': isMobile && mobileView === 'detail'
        }"
      >
        <div v-if="!selectedContact" class="crm-detail-empty">
          <EmptyState 
            icon="👤"
            title="选择一个联系人"
            description="从左侧列表中选择联系人查看详情"
          />
        </div>

        <div v-else class="crm-detail-content">
          <div class="crm-detail-header">
            <button 
              v-if="isMobile"
              class="crm-btn-icon"
              @click="goBackToList"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
            
            <div class="crm-detail-avatar">
              <span class="crm-detail-initials">
                {{ getInitials(selectedContact.firstName, selectedContact.lastName) }}
              </span>
            </div>
            
            <div class="crm-detail-name-section">
              <h2 class="crm-detail-name">
                {{ selectedContact.firstName }} {{ selectedContact.lastName }}
              </h2>
              <p class="crm-detail-subtitle">
                {{ selectedContact.position || '职位' }}
                <span v-if="selectedContact.company && selectedContact.position"> · </span>
                {{ selectedContact.company || '公司' }}
              </p>
            </div>
            
            <div class="crm-detail-actions">
              <button 
                class="crm-btn-icon"
                @click="toggleFavorite"
                :title="selectedContact.isFavorite ? '取消收藏' : '收藏'"
              >
                <svg 
                  v-if="selectedContact.isFavorite"
                  xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" 
                  fill="#f59e0b" stroke="#f59e0b" 
                  stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
                <svg 
                  v-else
                  xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" 
                  fill="none" stroke="currentColor" 
                  stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
              </button>
              <button 
                class="crm-btn-icon"
                @click="openEditContactModal"
                title="编辑"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                  <path d="m15 5 4 4"/>
                </svg>
              </button>
              <button 
                class="crm-btn-icon"
                @click="confirmDeleteContact"
                title="删除"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 6h18"/>
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                </svg>
              </button>
            </div>
          </div>
          
          <div v-if="contactGroups.length > 0 || contactTags.length > 0" class="crm-detail-tags-section">
            <TagComponent 
              v-for="group in contactGroups" 
              :key="'group-' + group.id"
              :name="group.name"
              :color="group.color"
              size="md"
            />
            <TagComponent 
              v-for="tag in contactTags" 
              :key="'tag-' + tag.id"
              :name="tag.name"
              :color="tag.color"
              size="md"
            />
          </div>

          <div class="crm-detail-scroll">
            <div class="crm-card">
              <div class="crm-card-header">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="20" height="14" x="2" y="5" rx="2"/>
                  <line x1="2" x2="22" y1="10" y2="10"/>
                </svg>
                <span class="crm-card-title">基本信息</span>
              </div>
              <div class="crm-card-body">
                <div class="crm-info-grid">
                  <div v-if="selectedContact.email" class="crm-info-item">
                    <div class="crm-info-label">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect width="20" height="16" x="2" y="4" rx="2"/>
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                      </svg>
                      邮箱
                    </div>
                    <a :href="'mailto:' + selectedContact.email" class="crm-info-value link">
                      {{ selectedContact.email }}
                    </a>
                  </div>
                  
                  <div v-if="selectedContact.phone" class="crm-info-item">
                    <div class="crm-info-label">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                      </svg>
                      电话
                    </div>
                    <a :href="'tel:' + selectedContact.phone" class="crm-info-value link">
                      {{ selectedContact.phone }}
                    </a>
                  </div>
                  
                  <div v-if="selectedContact.company" class="crm-info-item">
                    <div class="crm-info-label">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect width="20" height="14" x="2" y="7" rx="2" ry="2"/>
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                      </svg>
                      公司
                    </div>
                    <span class="crm-info-value">{{ selectedContact.company }}</span>
                  </div>
                  
                  <div v-if="selectedContact.position" class="crm-info-item">
                    <div class="crm-info-label">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 7h-3a2 2 0 0 1-2-2V2"/>
                        <path d="M16 2H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9"/>
                        <path d="M4 16H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                      </svg>
                      职位
                    </div>
                    <span class="crm-info-value">{{ selectedContact.position }}</span>
                  </div>
                  
                  <div v-if="selectedContact.address" class="crm-info-item">
                    <div class="crm-info-label">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                        <circle cx="12" cy="10" r="3"/>
                      </svg>
                      地址
                    </div>
                    <span class="crm-info-value">{{ selectedContact.address }}</span>
                  </div>
                  
                  <div v-if="selectedContact.birthday" class="crm-info-item">
                    <div class="crm-info-label">
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M8 2v4"/>
                        <path d="M16 2v4"/>
                        <rect width="18" height="18" x="3" y="4" rx="2"/>
                        <path d="M3 10h18"/>
                      </svg>
                      生日
                    </div>
                    <span class="crm-info-value">{{ selectedContact.birthday }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="crm-card">
              <div class="crm-card-header">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
                </svg>
                <span class="crm-card-title">关系强度</span>
              </div>
              <div class="crm-card-body">
                <div class="crm-relationship-score">
                  <div class="crm-score-value">
                    <span :style="{ color: getRelationshipScoreColor(selectedContact.relationshipScore) }">
                      {{ selectedContact.relationshipScore }}
                    </span>
                    <span class="crm-score-max">/10</span>
                  </div>
                  <div class="crm-score-label">
                    {{ getRelationshipScoreLabel(selectedContact.relationshipScore) }}
                  </div>
                  <div class="crm-score-bar">
                    <div 
                      class="crm-score-fill"
                      :style="{ 
                        width: (selectedContact.relationshipScore * 10) + '%',
                        backgroundColor: getRelationshipScoreColor(selectedContact.relationshipScore)
                      }"
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            <div class="crm-card">
              <div class="crm-card-header">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
                <span class="crm-card-title">联系时间</span>
              </div>
              <div class="crm-card-body">
                <div class="crm-info-item">
                  <div class="crm-info-label">最近联系</div>
                  <span class="crm-info-value">
                    {{ selectedContact.lastContacted ? formatRelativeTime(selectedContact.lastContacted) : '从未联系' }}
                  </span>
                </div>
              </div>
            </div>

            <div v-if="selectedContact.notes" class="crm-card">
              <div class="crm-card-header">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <path d="M16 13H8"/>
                  <path d="M16 17H8"/>
                  <path d="M10 9H8"/>
                </svg>
                <span class="crm-card-title">备注</span>
              </div>
              <div class="crm-card-body">
                <p class="crm-notes">{{ selectedContact.notes }}</p>
              </div>
            </div>

            <div class="crm-card crm-timeline-card">
              <div class="crm-card-header">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
                <span class="crm-card-title">互动时间线</span>
                <button 
                  class="crm-btn crm-btn-sm crm-btn-primary-outline"
                  @click="openNewTimelineModal"
                >
                  添加记录
                </button>
              </div>
              <div class="crm-card-body">
                <Timeline 
                  :entries="selectedContactTimelines"
                  :show-actions="true"
                  @delete="handleDeleteTimeline"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <input 
      ref="csvFileInput"
      type="file" 
      accept=".csv"
      class="d-none"
      @change="handleCSVImport"
    />

    <ConfirmModal 
      v-model:show="showDeleteConfirmModal"
      title="确认删除"
      message="确定要删除这个联系人吗？此操作可以在回收站中撤销。"
      confirm-text="删除"
      cancel-text="取消"
      confirm-variant="danger"
      @confirm="handleDeleteContact"
    />

    <ConfirmModal 
      v-model:show="showBatchDeleteConfirmModal"
      title="确认批量删除"
      :message="`确定要删除选中的 ${selectedContactIds.length} 个联系人吗？此操作可以在回收站中撤销。`"
      confirm-text="删除"
      cancel-text="取消"
      confirm-variant="danger"
      @confirm="handleBatchDelete"
    />

    <div 
      v-if="showNewContactModal"
      class="modal-overlay"
    >
      <div class="modal-container modal-lg">
        <div class="modal-header">
          <h5 class="modal-title">新建联系人</h5>
          <button 
            type="button" 
            class="modal-close"
            @click="showNewContactModal = false"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="saveNewContact">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">名字 <span class="text-danger">*</span></label>
                <input 
                  type="text" 
                  class="form-input"
                  :class="{ 'form-input-error': formErrors.name }"
                  v-model="newContactForm.firstName"
                  placeholder="输入名字"
                />
              </div>
              <div class="form-group">
                <label class="form-label">姓氏 <span class="text-danger">*</span></label>
                <input 
                  type="text" 
                  class="form-input"
                  :class="{ 'form-input-error': formErrors.name }"
                  v-model="newContactForm.lastName"
                  placeholder="输入姓氏"
                />
              </div>
              <div v-if="formErrors.name" class="form-group col-full">
                <div class="form-error">{{ formErrors.name }}</div>
              </div>
              <div class="form-group">
                <label class="form-label">邮箱</label>
                <input 
                  type="email" 
                  class="form-input"
                  :class="{ 'form-input-error': formErrors.email }"
                  v-model="newContactForm.email"
                  placeholder="example@email.com"
                />
                <div v-if="formErrors.email" class="form-error">{{ formErrors.email }}</div>
              </div>
              <div class="form-group">
                <label class="form-label">电话</label>
                <input 
                  type="tel" 
                  class="form-input"
                  :class="{ 'form-input-error': formErrors.phone }"
                  v-model="newContactForm.phone"
                  placeholder="输入电话号码"
                />
                <div v-if="formErrors.phone" class="form-error">{{ formErrors.phone }}</div>
              </div>
              <div class="form-group">
                <label class="form-label">公司</label>
                <input 
                  type="text" 
                  class="form-input"
                  v-model="newContactForm.company"
                  placeholder="公司名称"
                />
              </div>
              <div class="form-group">
                <label class="form-label">职位</label>
                <input 
                  type="text" 
                  class="form-input"
                  v-model="newContactForm.position"
                  placeholder="职位名称"
                />
              </div>
              <div class="form-group col-full">
                <label class="form-label">地址</label>
                <input 
                  type="text" 
                  class="form-input"
                  v-model="newContactForm.address"
                  placeholder="详细地址"
                />
              </div>
              <div class="form-group">
                <label class="form-label">生日</label>
                <input 
                  type="date" 
                  class="form-input"
                  v-model="newContactForm.birthday"
                />
              </div>
              <div class="form-group">
                <label class="form-label">关系强度评分 (1-10)</label>
                <input 
                  type="range" 
                  class="form-range"
                  min="1" 
                  max="10"
                  v-model.number="newContactForm.relationshipScore"
                />
                <div class="form-range-info">
                  当前: {{ newContactForm.relationshipScore }} - {{ getRelationshipScoreLabel(newContactForm.relationshipScore) }}
                </div>
              </div>
              <div class="form-group col-full">
                <label class="form-label">备注</label>
                <textarea 
                  class="form-textarea"
                  rows="3"
                  v-model="newContactForm.notes"
                  placeholder="添加备注信息..."
                ></textarea>
              </div>
              <div class="form-group col-full">
                <label class="form-label">分组</label>
                <div class="form-options">
                  <label 
                    v-for="group in groups.filter(g => !g.system)" 
                    :key="group.id"
                    class="form-option"
                  >
                    <input 
                      type="checkbox" 
                      class="form-checkbox"
                      :checked="newContactForm.groups.includes(group.id)"
                      @change="toggleGroupInForm(group.id)"
                    />
                    <span class="form-option-dot" :style="{ backgroundColor: group.color }"></span>
                    <span class="form-option-text">{{ group.name }}</span>
                  </label>
                </div>
              </div>
              <div class="form-group col-full">
                <label class="form-label">标签</label>
                <div class="form-options">
                  <label 
                    v-for="tag in tags" 
                    :key="tag.id"
                    class="form-option"
                  >
                    <input 
                      type="checkbox" 
                      class="form-checkbox"
                      :checked="newContactForm.tags.includes(tag.id)"
                      @change="toggleTagInForm(tag.id)"
                    />
                    <span class="form-option-dot" :style="{ backgroundColor: tag.color }"></span>
                    <span class="form-option-text">{{ tag.name }}</span>
                  </label>
                </div>
              </div>
              <div class="form-group col-full">
                <label class="form-option">
                  <input 
                    type="checkbox" 
                    class="form-checkbox"
                    v-model="newContactForm.isFavorite"
                  />
                  <span class="form-option-text">⭐ 添加到收藏</span>
                </label>
              </div>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button 
            type="button" 
            class="crm-btn crm-btn-secondary"
            @click="showNewContactModal = false"
          >取消</button>
          <button 
            type="button" 
            class="crm-btn crm-btn-primary"
            @click="saveNewContact"
          >保存</button>
        </div>
      </div>
    </div>

    <div 
      v-if="showEditContactModal"
      class="modal-overlay"
    >
      <div class="modal-container modal-lg">
        <div class="modal-header">
          <h5 class="modal-title">编辑联系人</h5>
          <button 
            type="button" 
            class="modal-close"
            @click="showEditContactModal = false"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="saveEditContact">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">名字</label>
                <input 
                  type="text" 
                  class="form-input"
                  v-model="newContactForm.firstName"
                />
              </div>
              <div class="form-group">
                <label class="form-label">姓氏</label>
                <input 
                  type="text" 
                  class="form-input"
                  v-model="newContactForm.lastName"
                />
              </div>
              <div class="form-group">
                <label class="form-label">邮箱</label>
                <input 
                  type="email" 
                  class="form-input"
                  v-model="newContactForm.email"
                />
              </div>
              <div class="form-group">
                <label class="form-label">电话</label>
                <input 
                  type="tel" 
                  class="form-input"
                  v-model="newContactForm.phone"
                />
              </div>
              <div class="form-group">
                <label class="form-label">公司</label>
                <input 
                  type="text" 
                  class="form-input"
                  v-model="newContactForm.company"
                />
              </div>
              <div class="form-group">
                <label class="form-label">职位</label>
                <input 
                  type="text" 
                  class="form-input"
                  v-model="newContactForm.position"
                />
              </div>
              <div class="form-group col-full">
                <label class="form-label">地址</label>
                <input 
                  type="text" 
                  class="form-input"
                  v-model="newContactForm.address"
                />
              </div>
              <div class="form-group">
                <label class="form-label">生日</label>
                <input 
                  type="date" 
                  class="form-input"
                  v-model="newContactForm.birthday"
                />
              </div>
              <div class="form-group">
                <label class="form-label">关系强度评分 (1-10)</label>
                <input 
                  type="range" 
                  class="form-range"
                  min="1" 
                  max="10"
                  v-model.number="newContactForm.relationshipScore"
                />
                <div class="form-range-info">
                  当前: {{ newContactForm.relationshipScore }} - {{ getRelationshipScoreLabel(newContactForm.relationshipScore) }}
                </div>
              </div>
              <div class="form-group col-full">
                <label class="form-label">备注</label>
                <textarea 
                  class="form-textarea"
                  rows="3"
                  v-model="newContactForm.notes"
                ></textarea>
              </div>
              <div class="form-group col-full">
                <label class="form-label">分组</label>
                <div class="form-options">
                  <label 
                    v-for="group in groups.filter(g => !g.system)" 
                    :key="group.id"
                    class="form-option"
                  >
                    <input 
                      type="checkbox" 
                      class="form-checkbox"
                      :checked="newContactForm.groups.includes(group.id)"
                      @change="toggleGroupInForm(group.id)"
                    />
                    <span class="form-option-dot" :style="{ backgroundColor: group.color }"></span>
                    <span class="form-option-text">{{ group.name }}</span>
                  </label>
                </div>
              </div>
              <div class="form-group col-full">
                <label class="form-label">标签</label>
                <div class="form-options">
                  <label 
                    v-for="tag in tags" 
                    :key="tag.id"
                    class="form-option"
                  >
                    <input 
                      type="checkbox" 
                      class="form-checkbox"
                      :checked="newContactForm.tags.includes(tag.id)"
                      @change="toggleTagInForm(tag.id)"
                    />
                    <span class="form-option-dot" :style="{ backgroundColor: tag.color }"></span>
                    <span class="form-option-text">{{ tag.name }}</span>
                  </label>
                </div>
              </div>
              <div class="form-group col-full">
                <label class="form-option">
                  <input 
                    type="checkbox" 
                    class="form-checkbox"
                    v-model="newContactForm.isFavorite"
                  />
                  <span class="form-option-text">⭐ 添加到收藏</span>
                </label>
              </div>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button 
            type="button" 
            class="crm-btn crm-btn-secondary"
            @click="showEditContactModal = false"
          >取消</button>
          <button 
            type="button" 
            class="crm-btn crm-btn-primary"
            @click="saveEditContact"
          >保存</button>
        </div>
      </div>
    </div>

    <div 
      v-if="showNewTimelineModal"
      class="modal-overlay"
    >
      <div class="modal-container">
        <div class="modal-header">
          <h5 class="modal-title">添加互动记录</h5>
          <button 
            type="button" 
            class="modal-close"
            @click="showNewTimelineModal = false"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="saveNewTimeline">
            <div class="form-group">
              <label class="form-label">互动类型</label>
              <select 
                class="form-select"
                v-model="newTimelineForm.type"
              >
                <option value="note">📝 备注</option>
                <option value="call">📞 电话</option>
                <option value="email">📧 邮件</option>
                <option value="meeting">🤝 见面</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">内容</label>
              <textarea 
                class="form-textarea"
                :class="{ 'form-input-error': timelineFormErrors.content }"
                rows="4"
                v-model="newTimelineForm.content"
                placeholder="描述这次互动的内容..."
              ></textarea>
              <div v-if="timelineFormErrors.content" class="form-error">{{ timelineFormErrors.content }}</div>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button 
            type="button" 
            class="crm-btn crm-btn-secondary"
            @click="showNewTimelineModal = false"
          >取消</button>
          <button 
            type="button" 
            class="crm-btn crm-btn-primary"
            @click="saveNewTimeline"
          >保存</button>
        </div>
      </div>
    </div>

    <div 
      v-if="showNewGroupModal"
      class="modal-overlay"
    >
      <div class="modal-container">
        <div class="modal-header">
          <h5 class="modal-title">新建分组</h5>
          <button 
            type="button" 
            class="modal-close"
            @click="showNewGroupModal = false"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">分组名称</label>
            <input 
              type="text" 
              class="form-input"
              v-model="newGroupForm.name"
              placeholder="输入分组名称"
            />
          </div>
          <div class="form-group">
            <label class="form-label">颜色</label>
            <input 
              type="color" 
              class="form-input"
              v-model="newGroupForm.color"
            />
          </div>
        </div>
        <div class="modal-footer">
          <button 
            type="button" 
            class="crm-btn crm-btn-secondary"
            @click="showNewGroupModal = false"
          >取消</button>
          <button 
            type="button" 
            class="crm-btn crm-btn-primary"
            @click="saveNewGroup"
          >保存</button>
        </div>
      </div>
    </div>

    <div 
      v-if="showNewTagModal"
      class="modal-overlay"
    >
      <div class="modal-container">
        <div class="modal-header">
          <h5 class="modal-title">新建标签</h5>
          <button 
            type="button" 
            class="modal-close"
            @click="showNewTagModal = false"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">标签名称</label>
            <input 
              type="text" 
              class="form-input"
              v-model="newTagForm.name"
              placeholder="输入标签名称"
            />
          </div>
          <div class="form-group">
            <label class="form-label">颜色</label>
            <input 
              type="color" 
              class="form-input"
              v-model="newTagForm.color"
            />
          </div>
        </div>
        <div class="modal-footer">
          <button 
            type="button" 
            class="crm-btn crm-btn-secondary"
            @click="showNewTagModal = false"
          >取消</button>
          <button 
            type="button" 
            class="crm-btn crm-btn-primary"
            @click="saveNewTag"
          >保存</button>
        </div>
      </div>
    </div>

    <div 
      v-if="showDuplicatesModal"
      class="modal-overlay"
    >
      <div class="modal-container modal-lg">
        <div class="modal-header">
          <h5 class="modal-title">重复联系人检测</h5>
          <button 
            type="button" 
            class="modal-close"
            @click="showDuplicatesModal = false"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <EmptyState 
            v-if="duplicates.length === 0"
            icon="✅"
            title="未发现重复联系人"
            description="所有联系人都是唯一的"
          />
          
          <div v-else>
            <p class="text-muted mb-3">
              发现 {{ duplicates.length }} 组可能重复的联系人。请选择要保留的主联系人，然后点击合并。
            </p>
            
            <div v-for="(group, groupIndex) in duplicates" :key="groupIndex" class="mb-4">
              <h6 class="text-muted text-uppercase small fw-bold mb-2">第 {{ groupIndex + 1 }} 组重复</h6>
              <div class="list-group">
                <div 
                  v-for="contact in group.items" 
                  :key="contact.id"
                  class="list-group-item"
                  :class="{ 'border-primary bg-primary bg-opacity-10': duplicatePrimaryId === contact.id }"
                >
                  <div class="form-check">
                    <input 
                      type="radio" 
                      class="form-check-input"
                      :name="'duplicate-group-' + groupIndex"
                      :checked="duplicatePrimaryId === contact.id"
                      @change="setDuplicatePrimary(contact.id)"
                    />
                    <label class="form-check-label w-100">
                      <div class="d-flex justify-content-between align-items-center">
                        <div>
                          <strong>{{ contact.firstName }} {{ contact.lastName }}</strong>
                          <div v-if="contact.email" class="small text-muted">{{ contact.email }}</div>
                          <div v-if="contact.phone" class="small text-muted">{{ contact.phone }}</div>
                        </div>
                        <span 
                          v-if="duplicatePrimaryId === contact.id"
                          class="badge bg-primary"
                        >
                          保留
                        </span>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button 
            type="button" 
            class="crm-btn crm-btn-secondary"
            @click="showDuplicatesModal = false"
          >关闭</button>
          <button 
            v-if="duplicates.length > 0 && duplicatePrimaryId"
            type="button" 
            class="crm-btn crm-btn-warning"
            @click="handleMergeDuplicates"
          >合并选中的重复联系人</button>
        </div>
      </div>
    </div>

    <div 
      v-if="showTrashModal"
      class="modal-overlay"
    >
      <div class="modal-container modal-lg">
        <div class="modal-header">
          <h5 class="modal-title">🗑️ 回收站</h5>
          <button 
            type="button" 
            class="modal-close"
            @click="showTrashModal = false"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <EmptyState 
            v-if="trash.length === 0"
            icon="🗑️"
            title="回收站为空"
            description="没有已删除的项目"
          />
          
          <div v-else class="list-group">
            <div 
              v-for="item in trash" 
              :key="item.id"
              class="list-group-item d-flex justify-content-between align-items-center"
            >
              <div>
                <strong>
                  {{ item.type === 'contact' 
                    ? (item.data.firstName || '') + ' ' + (item.data.lastName || '')
                    : item.data.name 
                  }}
                </strong>
                <span class="text-muted ms-2 small">
                  {{ item.type === 'contact' ? '联系人' : item.type === 'group' ? '分组' : '标签' }}
                </span>
                <div class="text-muted small mt-1">
                  删除时间: {{ formatRelativeTime(item.deletedAt) }}
                </div>
              </div>
              <button 
                class="crm-btn crm-btn-sm crm-btn-primary-outline"
                @click="handleRestore(item)"
              >
                恢复
              </button>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button 
            type="button" 
            class="crm-btn crm-btn-secondary"
            @click="showTrashModal = false"
          >关闭</button>
          <button 
            v-if="trash.length > 0"
            type="button" 
            class="crm-btn crm-btn-danger"
            @click="handleEmptyTrash"
          >清空回收站</button>
        </div>
      </div>
    </div>

    <div 
      v-if="showBatchGroupModal"
      class="modal-overlay"
    >
      <div class="modal-container">
        <div class="modal-header">
          <h5 class="modal-title">批量修改分组</h5>
          <button 
            type="button" 
            class="modal-close"
            @click="showBatchGroupModal = false"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <p class="text-muted mb-3">
            已选择 {{ selectedContactIds.length }} 个联系人
          </p>
          
          <div class="form-group">
            <label class="form-label">目标分组</label>
            <select 
              class="form-select"
              v-model="batchGroupTargetId"
            >
              <option :value="null">不添加到任何分组</option>
              <option 
                v-for="group in groups.filter(g => !g.system)" 
                :key="group.id"
                :value="group.id"
              >
                {{ group.name }}
              </option>
            </select>
          </div>
          
          <div v-if="selectedGroupId !== 1" class="form-check">
            <input 
              type="checkbox" 
              class="form-checkbox"
              v-model="batchGroupRemoveFrom"
            />
            <label class="form-check-label">
              同时从当前分组 ({{ groups.find(g => g.id === selectedGroupId)?.name }}) 中移除
            </label>
          </div>
        </div>
        <div class="modal-footer">
          <button 
            type="button" 
            class="crm-btn crm-btn-secondary"
            @click="showBatchGroupModal = false"
          >取消</button>
          <button 
            type="button" 
            class="crm-btn crm-btn-primary"
            @click="handleBatchChangeGroup"
          >确认</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.crm-workspace {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: #f8fafc;
}

.crm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background-color: white;
  border-bottom: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  flex-shrink: 0;
}

.crm-header-left,
.crm-header-right {
  flex-shrink: 0;
}

.crm-header-center {
  flex: 1;
  max-width: 400px;
  margin: 0 24px;
}

.crm-logo {
  display: flex;
  align-items: center;
  gap: 10px;
}

.crm-logo svg {
  color: #3b82f6;
}

.crm-logo-text {
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
}

.crm-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background-color: #f1f5f9;
  border-radius: 8px;
  transition: all 0.15s ease;
}

.crm-search:focus-within {
  background-color: white;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  border: 1px solid #3b82f6;
}

.crm-search svg {
  color: #94a3b8;
  flex-shrink: 0;
}

.crm-search-input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 14px;
  color: #1e293b;
}

.crm-search-input::placeholder {
  color: #94a3b8;
}

.crm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 500;
  border-radius: 8px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.crm-btn-sm {
  padding: 6px 12px;
  font-size: 13px;
}

.crm-btn-primary {
  background-color: #3b82f6;
  color: white;
  border-color: #3b82f6;
}

.crm-btn-primary:hover {
  background-color: #2563eb;
  border-color: #2563eb;
}

.crm-btn-primary-outline {
  background-color: transparent;
  color: #3b82f6;
  border-color: #bfdbfe;
}

.crm-btn-primary-outline:hover {
  background-color: #eff6ff;
  border-color: #3b82f6;
}

.crm-btn-secondary {
  background-color: #f1f5f9;
  color: #475569;
  border-color: #e2e8f0;
}

.crm-btn-secondary:hover {
  background-color: #e2e8f0;
  border-color: #cbd5e1;
}

.crm-btn-danger {
  background-color: #ef4444;
  color: white;
  border-color: #ef4444;
}

.crm-btn-danger:hover {
  background-color: #dc2626;
  border-color: #dc2626;
}

.crm-btn-danger-outline {
  background-color: transparent;
  color: #ef4444;
  border-color: #fecaca;
}

.crm-btn-danger-outline:hover {
  background-color: #fef2f2;
  border-color: #ef4444;
}

.crm-btn-warning {
  background-color: #f59e0b;
  color: #1e293b;
  border-color: #f59e0b;
}

.crm-btn-warning:hover {
  background-color: #d97706;
  border-color: #d97706;
}

.crm-btn-ghost {
  background-color: transparent;
  color: #64748b;
  border-color: transparent;
  text-align: left;
  justify-content: flex-start;
  padding: 10px 12px;
}

.crm-btn-ghost:hover {
  background-color: #f1f5f9;
  color: #334155;
}

.crm-btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: #64748b;
  cursor: pointer;
  transition: all 0.15s ease;
}

.crm-btn-icon:hover {
  background-color: #f1f5f9;
  color: #334155;
}

.crm-main {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.crm-sidebar {
  width: 260px;
  background-color: white;
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.crm-sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.crm-stats-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}

.crm-stats-row {
  display: flex;
  gap: 8px;
}

.crm-stats-row > * {
  flex: 1;
}

.crm-section {
  margin-bottom: 20px;
}

.crm-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.crm-section-title {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #94a3b8;
}

.crm-group-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.crm-group-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  border: none;
  background: transparent;
  cursor: pointer;
  transition: all 0.15s ease;
  text-align: left;
}

.crm-group-item:hover {
  background-color: #f1f5f9;
}

.crm-group-item-active {
  background-color: #eff6ff;
}

.crm-group-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.crm-group-name {
  flex: 1;
  font-size: 14px;
  color: #334155;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.crm-group-item-active .crm-group-name {
  font-weight: 500;
  color: #1d4ed8;
}

.crm-group-count {
  font-size: 12px;
  color: #94a3b8;
  background-color: #f1f5f9;
  padding: 2px 8px;
  border-radius: 10px;
  flex-shrink: 0;
}

.crm-group-item-active .crm-group-count {
  background-color: #dbeafe;
  color: #1d4ed8;
}

.crm-tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.crm-actions {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.crm-list-panel {
  width: 380px;
  background-color: white;
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.crm-list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #e2e8f0;
  background-color: #f8fafc;
  flex-shrink: 0;
}

.crm-list-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.crm-list-count {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}

.crm-selected-count {
  font-size: 13px;
  color: #3b82f6;
  background-color: #eff6ff;
  padding: 2px 8px;
  border-radius: 10px;
}

.crm-list-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.crm-checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #64748b;
  cursor: pointer;
}

.crm-checkbox {
  width: 16px;
  height: 16px;
  accent-color: #3b82f6;
  cursor: pointer;
}

.crm-list-content {
  flex: 1;
  overflow-y: auto;
}

.crm-contact-list {
  display: flex;
  flex-direction: column;
}

.crm-contact-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
  transition: all 0.15s ease;
}

.crm-contact-item:hover {
  background-color: #f8fafc;
}

.crm-contact-item-active {
  background-color: #eff6ff;
  border-left: 3px solid #3b82f6;
}

.crm-contact-checkbox {
  padding-top: 2px;
  flex-shrink: 0;
}

.crm-contact-avatar {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.crm-contact-initials {
  font-size: 14px;
  font-weight: 600;
  color: white;
}

.crm-contact-info {
  flex: 1;
  min-width: 0;
}

.crm-contact-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.crm-contact-name {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.crm-contact-favorite {
  flex-shrink: 0;
}

.crm-contact-score {
  font-size: 11px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 10px;
  flex-shrink: 0;
}

.crm-contact-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 6px;
}

.crm-contact-detail-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #64748b;
}

.crm-contact-detail-item svg {
  color: #94a3b8;
  flex-shrink: 0;
}

.crm-contact-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 4px;
}

.crm-contact-last-contact {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #94a3b8;
}

.crm-detail-panel {
  flex: 1;
  background-color: #f8fafc;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.crm-detail-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.crm-detail-content {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.crm-detail-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px 24px;
  background-color: white;
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
}

.crm-detail-avatar {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.crm-detail-initials {
  font-size: 20px;
  font-weight: 600;
  color: white;
}

.crm-detail-name-section {
  flex: 1;
  min-width: 0;
}

.crm-detail-name {
  font-size: 20px;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
  margin-bottom: 4px;
}

.crm-detail-subtitle {
  font-size: 14px;
  color: #64748b;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.crm-detail-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.crm-detail-tags-section {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 24px;
  background-color: white;
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
}

.crm-detail-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
}

.crm-card {
  background-color: white;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  margin-bottom: 16px;
  overflow: hidden;
}

.crm-card:last-child {
  margin-bottom: 0;
}

.crm-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 18px;
  background-color: #f8fafc;
  border-bottom: 1px solid #f1f5f9;
}

.crm-card-header svg {
  color: #3b82f6;
  flex-shrink: 0;
}

.crm-card-title {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
  flex: 1;
}

.crm-card-header .crm-btn {
  flex-shrink: 0;
}

.crm-card-body {
  padding: 16px 18px;
}

.crm-info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.crm-info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.crm-info-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #94a3b8;
}

.crm-info-label svg {
  color: #cbd5e1;
}

.crm-info-value {
  font-size: 14px;
  color: #1e293b;
  word-break: break-all;
}

.crm-info-value.link {
  color: #3b82f6;
  text-decoration: none;
}

.crm-info-value.link:hover {
  text-decoration: underline;
}

.crm-relationship-score {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.crm-score-value {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.crm-score-value span:first-child {
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
}

.crm-score-max {
  font-size: 16px;
  font-weight: 500;
  color: #94a3b8;
}

.crm-score-label {
  font-size: 14px;
  font-weight: 500;
  color: #64748b;
}

.crm-score-bar {
  height: 8px;
  background-color: #e2e8f0;
  border-radius: 4px;
  overflow: hidden;
}

.crm-score-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.crm-notes {
  font-size: 14px;
  line-height: 1.6;
  color: #475569;
  margin: 0;
  white-space: pre-wrap;
}

.crm-timeline-card .crm-card-body {
  padding: 0;
}

.crm-timeline-card .crm-card-body > :first-child {
  padding: 12px 18px;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 16px;
}

.modal-container {
  width: 100%;
  max-width: 500px;
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  max-height: 90vh;
}

.modal-container.modal-lg {
  max-width: 600px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
}

.modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  margin: 0;
}

.modal-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.15s ease;
}

.modal-close:hover {
  background-color: #f1f5f9;
  color: #64748b;
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 20px;
  border-top: 1px solid #e2e8f0;
  flex-shrink: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.form-grid .col-full {
  grid-column: 1 / -1;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-label {
  font-size: 13px;
  font-weight: 500;
  color: #475569;
}

.form-input {
  width: 100%;
  padding: 10px 12px;
  font-size: 14px;
  color: #1e293b;
  background-color: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  outline: none;
  transition: all 0.15s ease;
}

.form-input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-input-error {
  border-color: #ef4444;
}

.form-textarea {
  min-height: 90px;
  resize: vertical;
}

.form-select {
  width: 100%;
  padding: 10px 12px;
  font-size: 14px;
  color: #1e293b;
  background-color: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  outline: none;
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
  background-position: right 10px center;
  background-repeat: no-repeat;
  background-size: 16px 16px;
  padding-right: 36px;
}

.form-select:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-range {
  width: 100%;
  margin: 8px 0;
}

.form-range-info {
  font-size: 13px;
  color: #64748b;
  text-align: center;
}

.form-options {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.form-option {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
  color: #475569;
}

.form-option-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.form-check {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.form-check-label {
  font-size: 13px;
  color: #475569;
  cursor: pointer;
}

.form-error {
  font-size: 12px;
  color: #ef4444;
}

.text-danger {
  color: #ef4444;
}

.text-muted {
  color: #94a3b8;
}

.list-group {
  display: flex;
  flex-direction: column;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
}

.list-group-item {
  padding: 12px 16px;
  border-bottom: 1px solid #f1f5f9;
}

.list-group-item:last-child {
  border-bottom: none;
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 500;
  border-radius: 6px;
}

.bg-primary {
  background-color: #3b82f6;
  color: white;
}

.d-none {
  display: none !important;
}

@media (max-width: 1024px) {
  .crm-sidebar {
    width: 220px;
  }
  
  .crm-list-panel {
    width: 340px;
  }
}

@media (max-width: 768px) {
  .crm-workspace {
    overflow: hidden;
  }
  
  .crm-header {
    padding: 10px 12px;
  }
  
  .crm-logo-text {
    display: none;
  }
  
  .crm-header-center {
    margin: 0 12px;
    max-width: none;
  }
  
  .crm-header-right .crm-btn span {
    display: none;
  }
  
  .crm-main {
    position: relative;
  }
  
  .crm-sidebar {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: 260px;
    z-index: 100;
    transform: translateX(-100%);
    transition: transform 0.2s ease;
  }
  
  .crm-sidebar-hidden {
    display: none;
  }
  
  .crm-list-panel,
  .crm-detail-panel {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    max-width: none;
    border-right: none;
  }
  
  .crm-list-panel-hidden {
    transform: translateX(-100%);
  }
  
  .crm-detail-panel-hidden {
    transform: translateX(100%);
  }
  
  .crm-info-grid {
    grid-template-columns: 1fr;
  }
  
  .form-grid {
    grid-template-columns: 1fr;
  }
  
  .crm-detail-header {
    padding: 16px;
    flex-wrap: wrap;
  }
  
  .crm-detail-avatar {
    width: 48px;
    height: 48px;
  }
  
  .crm-detail-name {
    font-size: 18px;
  }
  
  .crm-detail-scroll {
    padding: 16px;
  }
}
</style>
