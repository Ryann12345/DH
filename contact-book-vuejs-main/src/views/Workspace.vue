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
</script>

<template>
  <div class="crm-workspace">
    <header class="workspace-header bg-white border-bottom shadow-sm">
      <div class="container-fluid">
        <div class="d-flex justify-content-between align-items-center py-2">
          <div class="d-flex align-items-center">
            <h1 class="h5 mb-0 fw-bold text-primary">📇 CRM 联系人管理</h1>
          </div>
          
          <div class="d-flex gap-2">
            <div class="input-group input-group-sm" style="max-width: 250px;">
              <span class="input-group-text">🔍</span>
              <input 
                type="text" 
                class="form-control" 
                placeholder="搜索联系人..."
                v-model="searchQuery"
              />
            </div>
            
            <button 
              class="btn btn-primary btn-sm"
              @click="openNewContactModal"
            >
              ➕ 新建联系人
            </button>
          </div>
        </div>
      </div>
    </header>

    <main class="workspace-main">
      <div class="container-fluid p-0">
        <div class="row g-0 flex-nowrap">
          
          <div 
            class="col-md-3 col-lg-2 sidebar-column border-end bg-light"
            :class="{ 'd-none d-md-block': isMobile && mobileView !== 'list' }"
          >
            <div class="p-3">
              <div class="row g-1 mb-3">
                <div class="col-12">
                  <StatsCard 
                    icon="👥" 
                    title="总联系人" 
                    :value="statistics.totalContacts" 
                    variant="primary"
                    :compact="true"
                  />
                </div>
                <div class="col-6">
                  <StatsCard 
                    icon="⭐" 
                    title="收藏" 
                    :value="statistics.favoriteContacts" 
                    variant="warning"
                    :compact="true"
                  />
                </div>
                <div class="col-6">
                  <StatsCard 
                    icon="📅" 
                    title="近期联系" 
                    :value="statistics.recentContacts" 
                    variant="success"
                    :compact="true"
                  />
                </div>
              </div>

              <div class="mb-4">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <h6 class="mb-0 text-muted text-uppercase small fw-bold">分组</h6>
                  <button 
                    class="btn btn-sm btn-link p-0 text-muted"
                    @click="openNewGroupModal"
                  >
                    ➕
                  </button>
                </div>
                <div class="list-group list-group-flush">
                  <button 
                    v-for="group in groups" 
                    :key="group.id"
                    class="list-group-item list-group-item-action d-flex justify-content-between align-items-center border-0 rounded mb-1"
                    :class="{ 'active': selectedGroupId === group.id }"
                    @click="selectedGroupId = group.id"
                  >
                    <span class="d-flex align-items-center">
                      <span 
                        class="me-2"
                        :style="{ color: group.color }"
                      >
                        ●
                      </span>
                      {{ group.name }}
                    </span>
                    <span class="badge bg-secondary rounded-pill">
                      {{ getGroupContactCount(group.id) }}
                    </span>
                  </button>
                </div>
              </div>

              <div class="mb-4">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <h6 class="mb-0 text-muted text-uppercase small fw-bold">标签</h6>
                  <button 
                    class="btn btn-sm btn-link p-0 text-muted"
                    @click="openNewTagModal"
                  >
                    ➕
                  </button>
                </div>
                <div class="d-flex flex-wrap gap-1">
                  <TagComponent 
                    v-for="tag in tags" 
                    :key="tag.id"
                    :name="tag.name"
                    :color="tag.color"
                    size="sm"
                  />
                </div>
              </div>

              <div class="d-grid gap-2">
                <button 
                  class="btn btn-outline-secondary btn-sm"
                  @click="openDuplicatesModal"
                >
                  🔍 检测重复
                </button>
                <button 
                  class="btn btn-outline-secondary btn-sm"
                  @click="openTrashModal"
                >
                  🗑️ 回收站 ({{ trash.length }})
                </button>
                <button 
                  class="btn btn-outline-secondary btn-sm"
                  @click="triggerCSVImport"
                >
                  📥 导入 CSV
                </button>
                <button 
                  class="btn btn-outline-secondary btn-sm"
                  @click="handleExportCSV"
                >
                  📤 导出 CSV
                </button>
              </div>
            </div>
          </div>

          <div 
            class="col-md-4 col-lg-4 contacts-column"
            :class="{ 
              'd-none d-md-block': isMobile && mobileView === 'detail',
              'd-block': isMobile && mobileView === 'list'
            }"
          >
            <div class="p-3 border-bottom bg-white">
              <div class="d-flex justify-content-between align-items-center">
                <h6 class="mb-0 text-muted">
                  {{ filteredContacts.length }} 个联系人
                  <span v-if="selectedContactIds.length > 0">
                    (已选 {{ selectedContactIds.length }})
                  </span>
                </h6>
                
                <div v-if="filteredContacts.length > 0" class="d-flex gap-2">
                  <div class="form-check d-flex align-items-center">
                    <input 
                      type="checkbox" 
                      class="form-check-input me-1"
                      :checked="selectAll"
                      @change="toggleSelectAll"
                    />
                    <label class="form-check-label small text-muted">全选</label>
                  </div>
                  
                  <button 
                    v-if="selectedContactIds.length > 0"
                    class="btn btn-sm btn-outline-danger"
                    @click="openBatchDeleteConfirmModal"
                  >
                    🗑️ 删除
                  </button>
                  <button 
                    v-if="selectedContactIds.length > 0"
                    class="btn btn-sm btn-outline-primary"
                    @click="openBatchGroupModal"
                  >
                    👥 改分组
                  </button>
                </div>
              </div>
            </div>

            <div class="contacts-list overflow-auto" style="height: calc(100vh - 200px);">
              <EmptyState 
                v-if="filteredContacts.length === 0"
                icon="📭"
                title="暂无联系人"
                description="点击上方按钮添加第一个联系人"
                action-text="新建联系人"
                @action="openNewContactModal"
              />
              
              <div v-else class="list-group list-group-flush">
                <div 
                  v-for="contact in filteredContacts" 
                  :key="contact.id"
                  class="list-group-item list-group-item-action py-2"
                  :class="{ 'active': selectedContactId === contact.id }"
                  @click="selectContact(contact.id)"
                >
                  <div class="d-flex gap-2">
                    <div class="form-check flex-shrink-0 pt-1" @click.stop>
                      <input 
                        type="checkbox" 
                        class="form-check-input"
                        :checked="selectedContactIds.includes(contact.id)"
                        @change="toggleContactSelection(contact.id)"
                      />
                    </div>
                    
                    <div class="flex-grow-1 min-w-0">
                      <div class="d-flex align-items-center gap-2 mb-1">
                        <div 
                          class="avatar rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                          style="width: 32px; height: 32px; font-size: 0.75rem; background-color: #6c757d;"
                        >
                          {{ (contact.firstName[0] || '') + (contact.lastName[0] || '') }}
                        </div>
                        
                        <div class="min-w-0">
                          <div class="d-flex align-items-center gap-1">
                            <span class="fw-medium text-truncate">
                              {{ contact.firstName }} {{ contact.lastName }}
                            </span>
                            <span v-if="contact.isFavorite" class="text-warning flex-shrink-0">⭐</span>
                          </div>
                        </div>
                        
                        <div class="ms-auto flex-shrink-0">
                          <div 
                            class="badge rounded-pill"
                            :style="{ 
                              backgroundColor: getRelationshipScoreColor(contact.relationshipScore) + '20',
                              color: getRelationshipScoreColor(contact.relationshipScore)
                            }"
                          >
                            {{ getRelationshipScoreLabel(contact.relationshipScore) }}
                          </div>
                        </div>
                      </div>
                      
                      <div class="ms-5">
                        <div v-if="contact.phone" class="d-flex align-items-center gap-1 text-muted small mb-1">
                          <span>📞</span>
                          <span class="text-truncate">{{ contact.phone }}</span>
                        </div>
                        <div v-if="contact.email" class="d-flex align-items-center gap-1 text-muted small mb-1">
                          <span>📧</span>
                          <span class="text-truncate">{{ contact.email }}</span>
                        </div>
                        <div v-if="contact.company" class="d-flex align-items-center gap-1 text-muted small mb-1">
                          <span>🏢</span>
                          <span class="text-truncate">{{ contact.company }}</span>
                        </div>
                        
                        <div v-if="contact.tags.length > 0" class="d-flex flex-wrap gap-1 mt-1">
                          <TagComponent 
                            v-for="tagId in contact.tags" 
                            :key="tagId"
                            :name="tags.find(t => t.id === tagId)?.name || ''"
                            :color="tags.find(t => t.id === tagId)?.color || '#6c757d'"
                            size="sm"
                          />
                        </div>
                        
                        <div v-if="contact.lastContacted" class="text-muted small mt-1">
                          📅 最近联系: {{ formatRelativeTime(contact.lastContacted) }}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="col-md-5 col-lg-6 details-column border-start bg-white"
            :class="{ 
              'd-none d-md-block': isMobile && mobileView === 'list',
              'd-block': isMobile && mobileView === 'detail'
            }"
          >
            <div v-if="!selectedContact" class="h-100 d-flex align-items-center justify-content-center">
              <EmptyState 
                icon="👤"
                title="选择一个联系人"
                description="从左侧列表中选择联系人查看详情"
              />
            </div>

            <div v-else class="h-100 d-flex flex-column overflow-hidden">
              <div class="p-2 border-bottom bg-light">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <button 
                    v-if="isMobile"
                    class="btn btn-sm btn-link p-0 text-muted"
                    @click="goBackToList"
                  >
                    ← 返回
                  </button>
                  
                  <div class="flex-grow-1 text-center" :class="{ 'ms-3': isMobile }">
                    <h5 class="mb-0 fw-bold h6">
                      {{ selectedContact.firstName }} {{ selectedContact.lastName }}
                    </h5>
                    <small class="text-muted">{{ selectedContact.company || selectedContact.position || '无公司信息' }}</small>
                  </div>
                  
                  <div class="d-flex gap-1">
                    <button 
                      class="btn btn-sm btn-outline-warning"
                      @click="toggleFavorite"
                      title="收藏"
                    >
                      {{ selectedContact.isFavorite ? '⭐' : '☆' }}
                    </button>
                    <button 
                      class="btn btn-sm btn-outline-primary"
                      @click="openEditContactModal"
                      title="编辑"
                    >
                      ✏️
                    </button>
                    <button 
                      class="btn btn-sm btn-outline-danger"
                      @click="confirmDeleteContact"
                      title="删除"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <div class="d-flex flex-wrap gap-1">
                  <TagComponent 
                    v-for="group in contactGroups" 
                    :key="group.id"
                    :name="group.name"
                    :color="group.color"
                    size="sm"
                  />
                  <TagComponent 
                    v-for="tag in contactTags" 
                    :key="tag.id"
                    :name="tag.name"
                    :color="tag.color"
                    size="sm"
                  />
                </div>
              </div>

              <div class="flex-grow-1 overflow-auto">
                <div class="p-2 border-bottom">
                  <h6 class="text-muted text-uppercase small fw-bold mb-2">基本信息</h6>
                  
                  <div class="row g-2">
                    <div class="col-6" v-if="selectedContact.email">
                      <small class="text-muted d-block">邮箱</small>
                      <a :href="'mailto:' + selectedContact.email" class="text-decoration-none text-truncate d-block">
                        📧 {{ selectedContact.email }}
                      </a>
                    </div>
                    <div class="col-6" v-if="selectedContact.phone">
                      <small class="text-muted d-block">电话</small>
                      <a :href="'tel:' + selectedContact.phone" class="text-decoration-none">
                        📞 {{ selectedContact.phone }}
                      </a>
                    </div>
                    <div class="col-6" v-if="selectedContact.company">
                      <small class="text-muted d-block">公司</small>
                      <span class="text-truncate d-block">🏢 {{ selectedContact.company }}</span>
                    </div>
                    <div class="col-6" v-if="selectedContact.position">
                      <small class="text-muted d-block">职位</small>
                      <span class="text-truncate d-block">💼 {{ selectedContact.position }}</span>
                    </div>
                    <div class="col-12" v-if="selectedContact.address">
                      <small class="text-muted d-block">地址</small>
                      <span class="text-truncate d-block">📍 {{ selectedContact.address }}</span>
                    </div>
                    <div class="col-6" v-if="selectedContact.birthday">
                      <small class="text-muted d-block">生日</small>
                      <span>🎂 {{ selectedContact.birthday }}</span>
                    </div>
                    <div class="col-6">
                      <small class="text-muted d-block">关系强度</small>
                      <div class="d-flex align-items-center">
                        <div 
                          class="badge rounded-pill"
                          :style="{ 
                            backgroundColor: getRelationshipScoreColor(selectedContact.relationshipScore),
                            color: '#fff'
                          }"
                        >
                          {{ selectedContact.relationshipScore }}/10 - {{ getRelationshipScoreLabel(selectedContact.relationshipScore) }}
                        </div>
                      </div>
                    </div>
                    <div class="col-6">
                      <small class="text-muted d-block">最近联系</small>
                      <span>{{ selectedContact.lastContacted ? formatRelativeTime(selectedContact.lastContacted) : '从未联系' }}</span>
                    </div>
                  </div>
                  
                  <div v-if="selectedContact.notes" class="mt-2">
                    <small class="text-muted d-block">备注</small>
                    <p class="mb-0 mt-1 text-secondary small">{{ selectedContact.notes }}</p>
                  </div>
                </div>

                <div class="p-2">
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <h6 class="text-muted text-uppercase small fw-bold mb-0">互动时间线</h6>
                    <button 
                      class="btn btn-sm btn-primary"
                      @click="openNewTimelineModal"
                    >
                      ➕ 添加记录
                    </button>
                  </div>
                  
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
      class="modal fade show d-block"
      style="background-color: rgba(0,0,0,0.5);"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">新建联系人</h5>
            <button 
              type="button" 
              class="btn-close"
              @click="showNewContactModal = false"
            ></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="saveNewContact">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">名字 <span class="text-danger">*</span></label>
                  <input 
                    type="text" 
                    class="form-control"
                    :class="{ 'is-invalid': formErrors.name }"
                    v-model="newContactForm.firstName"
                    placeholder="输入名字"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">姓氏 <span class="text-danger">*</span></label>
                  <input 
                    type="text" 
                    class="form-control"
                    :class="{ 'is-invalid': formErrors.name }"
                    v-model="newContactForm.lastName"
                    placeholder="输入姓氏"
                  />
                </div>
                <div v-if="formErrors.name" class="col-12">
                  <div class="text-danger small">{{ formErrors.name }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label">邮箱</label>
                  <input 
                    type="email" 
                    class="form-control"
                    :class="{ 'is-invalid': formErrors.email }"
                    v-model="newContactForm.email"
                    placeholder="example@email.com"
                  />
                  <div v-if="formErrors.email" class="text-danger small mt-1">{{ formErrors.email }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label">电话</label>
                  <input 
                    type="tel" 
                    class="form-control"
                    :class="{ 'is-invalid': formErrors.phone }"
                    v-model="newContactForm.phone"
                    placeholder="输入电话号码"
                  />
                  <div v-if="formErrors.phone" class="text-danger small mt-1">{{ formErrors.phone }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label">公司</label>
                  <input 
                    type="text" 
                    class="form-control"
                    v-model="newContactForm.company"
                    placeholder="公司名称"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">职位</label>
                  <input 
                    type="text" 
                    class="form-control"
                    v-model="newContactForm.position"
                    placeholder="职位名称"
                  />
                </div>
                <div class="col-12">
                  <label class="form-label">地址</label>
                  <input 
                    type="text" 
                    class="form-control"
                    v-model="newContactForm.address"
                    placeholder="详细地址"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">生日</label>
                  <input 
                    type="date" 
                    class="form-control"
                    v-model="newContactForm.birthday"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">关系强度评分 (1-10)</label>
                  <input 
                    type="range" 
                    class="form-range"
                    min="1" 
                    max="10"
                    v-model.number="newContactForm.relationshipScore"
                  />
                  <div class="text-center small text-muted">
                    当前: {{ newContactForm.relationshipScore }} - {{ getRelationshipScoreLabel(newContactForm.relationshipScore) }}
                  </div>
                </div>
                <div class="col-12">
                  <label class="form-label">备注</label>
                  <textarea 
                    class="form-control"
                    rows="3"
                    v-model="newContactForm.notes"
                    placeholder="添加备注信息..."
                  ></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label">分组</label>
                  <div class="d-flex flex-wrap gap-2">
                    <div 
                      v-for="group in groups.filter(g => !g.system)" 
                      :key="group.id"
                      class="form-check form-check-inline"
                    >
                      <input 
                        type="checkbox" 
                        class="form-check-input"
                        :id="'group-' + group.id"
                        :checked="newContactForm.groups.includes(group.id)"
                        @change="toggleGroupInForm(group.id)"
                      />
                      <label 
                        class="form-check-label"
                        :for="'group-' + group.id"
                      >
                        <span 
                          class="me-1"
                          :style="{ color: group.color }"
                        >●</span>
                        {{ group.name }}
                      </label>
                    </div>
                  </div>
                </div>
                <div class="col-12">
                  <label class="form-label">标签</label>
                  <div class="d-flex flex-wrap gap-2">
                    <div 
                      v-for="tag in tags" 
                      :key="tag.id"
                      class="form-check form-check-inline"
                    >
                      <input 
                        type="checkbox" 
                        class="form-check-input"
                        :id="'tag-' + tag.id"
                        :checked="newContactForm.tags.includes(tag.id)"
                        @change="toggleTagInForm(tag.id)"
                      />
                      <label 
                        class="form-check-label"
                        :for="'tag-' + tag.id"
                      >
                        <span 
                          class="me-1"
                          :style="{ color: tag.color }"
                        >●</span>
                        {{ tag.name }}
                      </label>
                    </div>
                  </div>
                </div>
                <div class="col-12">
                  <div class="form-check">
                    <input 
                      type="checkbox" 
                      class="form-check-input"
                      id="isFavorite"
                      v-model="newContactForm.isFavorite"
                    />
                    <label class="form-check-label" for="isFavorite">
                      ⭐ 添加到收藏
                    </label>
                  </div>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button 
              type="button" 
              class="btn btn-secondary"
              @click="showNewContactModal = false"
            >取消</button>
            <button 
              type="button" 
              class="btn btn-primary"
              @click="saveNewContact"
            >保存</button>
          </div>
        </div>
      </div>
    </div>

    <div 
      v-if="showEditContactModal"
      class="modal fade show d-block"
      style="background-color: rgba(0,0,0,0.5);"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">编辑联系人</h5>
            <button 
              type="button" 
              class="btn-close"
              @click="showEditContactModal = false"
            ></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="saveEditContact">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">名字</label>
                  <input 
                    type="text" 
                    class="form-control"
                    v-model="newContactForm.firstName"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">姓氏</label>
                  <input 
                    type="text" 
                    class="form-control"
                    v-model="newContactForm.lastName"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">邮箱</label>
                  <input 
                    type="email" 
                    class="form-control"
                    v-model="newContactForm.email"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">电话</label>
                  <input 
                    type="tel" 
                    class="form-control"
                    v-model="newContactForm.phone"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">公司</label>
                  <input 
                    type="text" 
                    class="form-control"
                    v-model="newContactForm.company"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">职位</label>
                  <input 
                    type="text" 
                    class="form-control"
                    v-model="newContactForm.position"
                  />
                </div>
                <div class="col-12">
                  <label class="form-label">地址</label>
                  <input 
                    type="text" 
                    class="form-control"
                    v-model="newContactForm.address"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">生日</label>
                  <input 
                    type="date" 
                    class="form-control"
                    v-model="newContactForm.birthday"
                  />
                </div>
                <div class="col-md-6">
                  <label class="form-label">关系强度评分 (1-10)</label>
                  <input 
                    type="range" 
                    class="form-range"
                    min="1" 
                    max="10"
                    v-model.number="newContactForm.relationshipScore"
                  />
                  <div class="text-center small text-muted">
                    当前: {{ newContactForm.relationshipScore }} - {{ getRelationshipScoreLabel(newContactForm.relationshipScore) }}
                  </div>
                </div>
                <div class="col-12">
                  <label class="form-label">备注</label>
                  <textarea 
                    class="form-control"
                    rows="3"
                    v-model="newContactForm.notes"
                  ></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label">分组</label>
                  <div class="d-flex flex-wrap gap-2">
                    <div 
                      v-for="group in groups.filter(g => !g.system)" 
                      :key="group.id"
                      class="form-check form-check-inline"
                    >
                      <input 
                        type="checkbox" 
                        class="form-check-input"
                        :id="'edit-group-' + group.id"
                        :checked="newContactForm.groups.includes(group.id)"
                        @change="toggleGroupInForm(group.id)"
                      />
                      <label 
                        class="form-check-label"
                        :for="'edit-group-' + group.id"
                      >
                        <span 
                          class="me-1"
                          :style="{ color: group.color }"
                        >●</span>
                        {{ group.name }}
                      </label>
                    </div>
                  </div>
                </div>
                <div class="col-12">
                  <label class="form-label">标签</label>
                  <div class="d-flex flex-wrap gap-2">
                    <div 
                      v-for="tag in tags" 
                      :key="tag.id"
                      class="form-check form-check-inline"
                    >
                      <input 
                        type="checkbox" 
                        class="form-check-input"
                        :id="'edit-tag-' + tag.id"
                        :checked="newContactForm.tags.includes(tag.id)"
                        @change="toggleTagInForm(tag.id)"
                      />
                      <label 
                        class="form-check-label"
                        :for="'edit-tag-' + tag.id"
                      >
                        <span 
                          class="me-1"
                          :style="{ color: tag.color }"
                        >●</span>
                        {{ tag.name }}
                      </label>
                    </div>
                  </div>
                </div>
                <div class="col-12">
                  <div class="form-check">
                    <input 
                      type="checkbox" 
                      class="form-check-input"
                      id="editIsFavorite"
                      v-model="newContactForm.isFavorite"
                    />
                    <label class="form-check-label" for="editIsFavorite">
                      ⭐ 添加到收藏
                    </label>
                  </div>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button 
              type="button" 
              class="btn btn-secondary"
              @click="showEditContactModal = false"
            >取消</button>
            <button 
              type="button" 
              class="btn btn-primary"
              @click="saveEditContact"
            >保存</button>
          </div>
        </div>
      </div>
    </div>

    <div 
      v-if="showNewTimelineModal"
      class="modal fade show d-block"
      style="background-color: rgba(0,0,0,0.5);"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">添加互动记录</h5>
            <button 
              type="button" 
              class="btn-close"
              @click="showNewTimelineModal = false"
            ></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="saveNewTimeline">
              <div class="mb-3">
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
              <div class="mb-3">
                <label class="form-label">内容</label>
                <textarea 
                  class="form-control"
                  :class="{ 'is-invalid': timelineFormErrors.content }"
                  rows="4"
                  v-model="newTimelineForm.content"
                  placeholder="描述这次互动的内容..."
                ></textarea>
                <div v-if="timelineFormErrors.content" class="text-danger small mt-1">{{ timelineFormErrors.content }}</div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button 
              type="button" 
              class="btn btn-secondary"
              @click="showNewTimelineModal = false"
            >取消</button>
            <button 
              type="button" 
              class="btn btn-primary"
              @click="saveNewTimeline"
            >保存</button>
          </div>
        </div>
      </div>
    </div>

    <div 
      v-if="showNewGroupModal"
      class="modal fade show d-block"
      style="background-color: rgba(0,0,0,0.5);"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">新建分组</h5>
            <button 
              type="button" 
              class="btn-close"
              @click="showNewGroupModal = false"
            ></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label class="form-label">分组名称</label>
              <input 
                type="text" 
                class="form-control"
                v-model="newGroupForm.name"
                placeholder="输入分组名称"
              />
            </div>
            <div class="mb-3">
              <label class="form-label">颜色</label>
              <input 
                type="color" 
                class="form-control form-control-color"
                v-model="newGroupForm.color"
              />
            </div>
          </div>
          <div class="modal-footer">
            <button 
              type="button" 
              class="btn btn-secondary"
              @click="showNewGroupModal = false"
            >取消</button>
            <button 
              type="button" 
              class="btn btn-primary"
              @click="saveNewGroup"
            >保存</button>
          </div>
        </div>
      </div>
    </div>

    <div 
      v-if="showNewTagModal"
      class="modal fade show d-block"
      style="background-color: rgba(0,0,0,0.5);"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">新建标签</h5>
            <button 
              type="button" 
              class="btn-close"
              @click="showNewTagModal = false"
            ></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label class="form-label">标签名称</label>
              <input 
                type="text" 
                class="form-control"
                v-model="newTagForm.name"
                placeholder="输入标签名称"
              />
            </div>
            <div class="mb-3">
              <label class="form-label">颜色</label>
              <input 
                type="color" 
                class="form-control form-control-color"
                v-model="newTagForm.color"
              />
            </div>
          </div>
          <div class="modal-footer">
            <button 
              type="button" 
              class="btn btn-secondary"
              @click="showNewTagModal = false"
            >取消</button>
            <button 
              type="button" 
              class="btn btn-primary"
              @click="saveNewTag"
            >保存</button>
          </div>
        </div>
      </div>
    </div>

    <div 
      v-if="showDuplicatesModal"
      class="modal fade show d-block"
      style="background-color: rgba(0,0,0,0.5);"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">重复联系人检测</h5>
            <button 
              type="button" 
              class="btn-close"
              @click="showDuplicatesModal = false"
            ></button>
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
              class="btn btn-secondary"
              @click="showDuplicatesModal = false"
            >关闭</button>
            <button 
              v-if="duplicates.length > 0 && duplicatePrimaryId"
              type="button" 
              class="btn btn-warning"
              @click="handleMergeDuplicates"
            >合并选中的重复联系人</button>
          </div>
        </div>
      </div>
    </div>

    <div 
      v-if="showTrashModal"
      class="modal fade show d-block"
      style="background-color: rgba(0,0,0,0.5);"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">🗑️ 回收站</h5>
            <button 
              type="button" 
              class="btn-close"
              @click="showTrashModal = false"
            ></button>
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
                  <span class="me-2">
                    {{ item.type === 'contact' ? '👤' : item.type === 'group' ? '👥' : '🏷️' }}
                  </span>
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
                  class="btn btn-sm btn-outline-primary"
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
              class="btn btn-secondary"
              @click="showTrashModal = false"
            >关闭</button>
            <button 
              v-if="trash.length > 0"
              type="button" 
              class="btn btn-danger"
              @click="handleEmptyTrash"
            >清空回收站</button>
          </div>
        </div>
      </div>
    </div>

    <div 
      v-if="showBatchGroupModal"
      class="modal fade show d-block"
      style="background-color: rgba(0,0,0,0.5);"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">批量修改分组</h5>
            <button 
              type="button" 
              class="btn-close"
              @click="showBatchGroupModal = false"
            ></button>
          </div>
          <div class="modal-body">
            <p class="text-muted mb-3">
              已选择 {{ selectedContactIds.length }} 个联系人
            </p>
            
            <div class="mb-3">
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
                class="form-check-input"
                id="removeFromCurrent"
                v-model="batchGroupRemoveFrom"
              />
              <label class="form-check-label" for="removeFromCurrent">
                同时从当前分组 ({{ groups.find(g => g.id === selectedGroupId)?.name }}) 中移除
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button 
              type="button" 
              class="btn btn-secondary"
              @click="showBatchGroupModal = false"
            >取消</button>
            <button 
              type="button" 
              class="btn btn-primary"
              @click="handleBatchChangeGroup"
            >确认</button>
          </div>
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
}

.workspace-header {
  flex-shrink: 0;
  z-index: 1000;
}

.workspace-main {
  flex-grow: 1;
  overflow: hidden;
}

.sidebar-column {
  height: calc(100vh - 56px);
  overflow-y: auto;
}

.contacts-column {
  height: calc(100vh - 56px);
  display: flex;
  flex-direction: column;
}

.details-column {
  height: calc(100vh - 56px);
  display: flex;
  flex-direction: column;
}

.avatar {
  user-select: none;
}

.list-group-item.active {
  background-color: #e7f1ff;
  border-color: #cfe2ff;
  color: #052c65;
}

.badge.bg-primary {
  color: #fff;
}

@media (max-width: 767.98px) {
  .sidebar-column,
  .contacts-column,
  .details-column {
    height: calc(100vh - 56px);
  }
  
  .workspace-main .row {
    min-height: 100%;
  }
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a1a1a1;
}
</style>
