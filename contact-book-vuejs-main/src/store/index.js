import { ref, computed } from 'vue'
import { generateId, formatDate, parseCSV, exportToCSV, findDuplicates } from '../utils'

const STORAGE_KEYS = {
  CONTACTS: 'crm_contacts',
  GROUPS: 'crm_groups',
  TAGS: 'crm_tags',
  TIMELINES: 'crm_timelines',
  TRASH: 'crm_trash'
}

const defaultGroups = [
  { id: 1, name: '全部联系人', color: '#6c757d', system: true },
  { id: 2, name: '家人', color: '#dc3545', system: false },
  { id: 3, name: '朋友', color: '#28a745', system: false },
  { id: 4, name: '同事', color: '#007bff', system: false },
  { id: 5, name: '客户', color: '#ffc107', system: false }
]

const defaultTags = [
  { id: 1, name: '重要', color: '#dc3545' },
  { id: 2, name: '潜在客户', color: '#28a745' },
  { id: 3, name: '合作伙伴', color: '#007bff' },
  { id: 4, name: '待跟进', color: '#ffc107' }
]

function loadFromStorage(key, defaultValue = []) {
  try {
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) : defaultValue
  } catch {
    return defaultValue
  }
}

function saveToStorage(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (e) {
    console.error('Failed to save to localStorage:', e)
  }
}

const contacts = ref(loadFromStorage(STORAGE_KEYS.CONTACTS, []))
const groups = ref(loadFromStorage(STORAGE_KEYS.GROUPS, defaultGroups))
const tags = ref(loadFromStorage(STORAGE_KEYS.TAGS, defaultTags))
const timelines = ref(loadFromStorage(STORAGE_KEYS.TIMELINES, []))
const trash = ref(loadFromStorage(STORAGE_KEYS.TRASH, []))

function createContact(contactData) {
  const newContact = {
    id: generateId(),
    firstName: contactData.firstName || '',
    lastName: contactData.lastName || '',
    email: contactData.email || '',
    phone: contactData.phone || '',
    company: contactData.company || '',
    position: contactData.position || '',
    address: contactData.address || '',
    birthday: contactData.birthday || '',
    notes: contactData.notes || '',
    tags: contactData.tags || [],
    groups: contactData.groups || [],
    isFavorite: contactData.isFavorite || false,
    relationshipScore: contactData.relationshipScore || 5,
    lastContacted: contactData.lastContacted || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
  contacts.value.push(newContact)
  saveToStorage(STORAGE_KEYS.CONTACTS, contacts.value)
  return newContact
}

function updateContact(id, updates) {
  const index = contacts.value.findIndex(c => c.id === id)
  if (index !== -1) {
    contacts.value[index] = {
      ...contacts.value[index],
      ...updates,
      updatedAt: new Date().toISOString()
    }
    saveToStorage(STORAGE_KEYS.CONTACTS, contacts.value)
    return contacts.value[index]
  }
  return null
}

function deleteContact(id) {
  const index = contacts.value.findIndex(c => c.id === id)
  if (index !== -1) {
    const deletedContact = contacts.value.splice(index, 1)[0]
    addToTrash('contact', deletedContact)
    saveToStorage(STORAGE_KEYS.CONTACTS, contacts.value)
    return true
  }
  return false
}

function getContactById(id) {
  return contacts.value.find(c => c.id === id) || null
}

function createGroup(name, color) {
  const newGroup = {
    id: generateId(),
    name,
    color: color || '#6c757d',
    system: false,
    createdAt: new Date().toISOString()
  }
  groups.value.push(newGroup)
  saveToStorage(STORAGE_KEYS.GROUPS, groups.value)
  return newGroup
}

function updateGroup(id, updates) {
  const index = groups.value.findIndex(g => g.id === id)
  if (index !== -1 && !groups.value[index].system) {
    groups.value[index] = {
      ...groups.value[index],
      ...updates
    }
    saveToStorage(STORAGE_KEYS.GROUPS, groups.value)
    return groups.value[index]
  }
  return null
}

function deleteGroup(id) {
  const index = groups.value.findIndex(g => g.id === id)
  if (index !== -1 && !groups.value[index].system) {
    const deletedGroup = groups.value.splice(index, 1)[0]
    contacts.value.forEach(contact => {
      contact.groups = contact.groups.filter(gId => gId !== id)
    })
    addToTrash('group', deletedGroup)
    saveToStorage(STORAGE_KEYS.GROUPS, groups.value)
    saveToStorage(STORAGE_KEYS.CONTACTS, contacts.value)
    return true
  }
  return false
}

function createTag(name, color) {
  const newTag = {
    id: generateId(),
    name,
    color: color || '#6c757d',
    createdAt: new Date().toISOString()
  }
  tags.value.push(newTag)
  saveToStorage(STORAGE_KEYS.TAGS, tags.value)
  return newTag
}

function updateTag(id, updates) {
  const index = tags.value.findIndex(t => t.id === id)
  if (index !== -1) {
    tags.value[index] = {
      ...tags.value[index],
      ...updates
    }
    saveToStorage(STORAGE_KEYS.TAGS, tags.value)
    return tags.value[index]
  }
  return null
}

function deleteTag(id) {
  const index = tags.value.findIndex(t => t.id === id)
  if (index !== -1) {
    const deletedTag = tags.value.splice(index, 1)[0]
    contacts.value.forEach(contact => {
      contact.tags = contact.tags.filter(tId => tId !== id)
    })
    addToTrash('tag', deletedTag)
    saveToStorage(STORAGE_KEYS.TAGS, tags.value)
    saveToStorage(STORAGE_KEYS.CONTACTS, contacts.value)
    return true
  }
  return false
}

function createTimelineEntry(contactId, type, content, relatedData = {}) {
  const validTypes = ['call', 'email', 'meeting', 'note']
  if (!validTypes.includes(type)) {
    console.error('Invalid timeline type:', type)
    return null
  }
  
  const entry = {
    id: generateId(),
    contactId,
    type,
    content,
    relatedData,
    createdAt: new Date().toISOString()
  }
  
  timelines.value.push(entry)
  saveToStorage(STORAGE_KEYS.TIMELINES, timelines.value)
  
  updateContact(contactId, { lastContacted: new Date().toISOString() })
  
  return entry
}

function getTimelinesByContact(contactId) {
  return timelines.value
    .filter(t => t.contactId === contactId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

function deleteTimelineEntry(id) {
  const index = timelines.value.findIndex(t => t.id === id)
  if (index !== -1) {
    timelines.value.splice(index, 1)
    saveToStorage(STORAGE_KEYS.TIMELINES, timelines.value)
    return true
  }
  return false
}

function addToTrash(type, data) {
  const trashItem = {
    id: generateId(),
    type,
    data,
    deletedAt: new Date().toISOString()
  }
  trash.value.push(trashItem)
  saveToStorage(STORAGE_KEYS.TRASH, trash.value)
  return trashItem
}

function restoreFromTrash(trashId) {
  const index = trash.value.findIndex(t => t.id === trashId)
  if (index === -1) return false
  
  const trashItem = trash.value.splice(index, 1)[0]
  
  switch (trashItem.type) {
    case 'contact':
      contacts.value.push(trashItem.data)
      saveToStorage(STORAGE_KEYS.CONTACTS, contacts.value)
      break
    case 'group':
      groups.value.push(trashItem.data)
      saveToStorage(STORAGE_KEYS.GROUPS, groups.value)
      break
    case 'tag':
      tags.value.push(trashItem.data)
      saveToStorage(STORAGE_KEYS.TAGS, tags.value)
      break
  }
  
  saveToStorage(STORAGE_KEYS.TRASH, trash.value)
  return true
}

function emptyTrash() {
  trash.value = []
  saveToStorage(STORAGE_KEYS.TRASH, trash.value)
}

function getStatistics() {
  const now = new Date()
  const oneWeekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000)
  
  return {
    totalContacts: contacts.value.length,
    favoriteContacts: contacts.value.filter(c => c.isFavorite).length,
    recentContacts: contacts.value.filter(c => {
      if (!c.lastContacted) return false
      return new Date(c.lastContacted) >= oneWeekAgo
    }).length,
    groups: groups.value.filter(g => !g.system).length,
    tags: tags.value.length
  }
}

function batchDeleteContacts(ids) {
  let deletedCount = 0
  ids.forEach(id => {
    if (deleteContact(id)) {
      deletedCount++
    }
  })
  return deletedCount
}

function batchChangeGroup(contactIds, oldGroupId, newGroupId) {
  let updatedCount = 0
  contactIds.forEach(contactId => {
    const contact = getContactById(contactId)
    if (contact) {
      let newGroups = [...contact.groups]
      if (oldGroupId) {
        newGroups = newGroups.filter(gId => gId !== oldGroupId)
      }
      if (newGroupId && !newGroups.includes(newGroupId)) {
        newGroups.push(newGroupId)
      }
      updateContact(contactId, { groups: newGroups })
      updatedCount++
    }
  })
  return updatedCount
}

function exportContactsToCSV(contactIds = null) {
  const contactsToExport = contactIds 
    ? contacts.value.filter(c => contactIds.includes(c.id))
    : contacts.value
  
  const headers = [
    'ID', 'FirstName', 'LastName', 'Email', 'Phone', 'Company', 
    'Position', 'Address', 'Birthday', 'Notes', 'IsFavorite', 
    'RelationshipScore', 'LastContacted', 'CreatedAt', 'UpdatedAt'
  ]
  
  const rows = contactsToExport.map(contact => [
    contact.id,
    contact.firstName,
    contact.lastName,
    contact.email,
    contact.phone,
    contact.company,
    contact.position,
    contact.address,
    contact.birthday,
    contact.notes,
    contact.isFavorite ? 'Yes' : 'No',
    contact.relationshipScore,
    contact.lastContacted || '',
    contact.createdAt,
    contact.updatedAt
  ])
  
  return exportToCSV(headers, rows, 'contacts.csv')
}

function importContactsFromCSV(csvContent) {
  const { headers, rows } = parseCSV(csvContent)
  if (!headers || !rows) return { success: false, count: 0, errors: ['Invalid CSV format'] }
  
  const errors = []
  let importedCount = 0
  
  rows.forEach((row, index) => {
    try {
      const contactData = {}
      
      headers.forEach((header, hIndex) => {
        const value = row[hIndex] || ''
        switch (header.toLowerCase()) {
          case 'firstname':
          case 'first name':
            contactData.firstName = value
            break
          case 'lastname':
          case 'last name':
            contactData.lastName = value
            break
          case 'email':
            contactData.email = value
            break
          case 'phone':
            contactData.phone = value
            break
          case 'company':
            contactData.company = value
            break
          case 'position':
            contactData.position = value
            break
          case 'address':
            contactData.address = value
            break
          case 'birthday':
            contactData.birthday = value
            break
          case 'notes':
            contactData.notes = value
            break
          case 'isfavorite':
          case 'is favorite':
            contactData.isFavorite = value.toLowerCase() === 'yes' || value === 'true'
            break
          case 'relationshipscore':
          case 'relationship score':
            contactData.relationshipScore = parseInt(value) || 5
            break
        }
      })
      
      if (contactData.firstName || contactData.lastName) {
        createContact(contactData)
        importedCount++
      } else {
        errors.push(`Row ${index + 1}: Missing first name or last name`)
      }
    } catch (e) {
      errors.push(`Row ${index + 1}: ${e.message}`)
    }
  })
  
  return {
    success: importedCount > 0,
    count: importedCount,
    errors
  }
}

function checkDuplicateContacts() {
  return findDuplicates(contacts.value, ['firstName', 'lastName', 'email', 'phone'])
}

function mergeContacts(primaryId, secondaryIds) {
  const primaryContact = getContactById(primaryId)
  if (!primaryContact) return false
  
  secondaryIds.forEach(secondaryId => {
    const secondaryContact = getContactById(secondaryId)
    if (secondaryContact) {
      if (!primaryContact.email && secondaryContact.email) {
        primaryContact.email = secondaryContact.email
      }
      if (!primaryContact.phone && secondaryContact.phone) {
        primaryContact.phone = secondaryContact.phone
      }
      if (!primaryContact.company && secondaryContact.company) {
        primaryContact.company = secondaryContact.company
      }
      if (!primaryContact.position && secondaryContact.position) {
        primaryContact.position = secondaryContact.position
      }
      if (!primaryContact.address && secondaryContact.address) {
        primaryContact.address = secondaryContact.address
      }
      if (!primaryContact.birthday && secondaryContact.birthday) {
        primaryContact.birthday = secondaryContact.birthday
      }
      if (secondaryContact.notes) {
        primaryContact.notes = (primaryContact.notes || '') + 
          (primaryContact.notes ? '\n\n' : '') + 
          `[Merged from ${secondaryContact.firstName} ${secondaryContact.lastName}]\n${secondaryContact.notes}`
      }
      
      secondaryContact.tags.forEach(tagId => {
        if (!primaryContact.tags.includes(tagId)) {
          primaryContact.tags.push(tagId)
        }
      })
      
      secondaryContact.groups.forEach(groupId => {
        if (!primaryContact.groups.includes(groupId)) {
          primaryContact.groups.push(groupId)
        }
      })
      
      if (secondaryContact.lastContacted) {
        if (!primaryContact.lastContacted || 
            new Date(secondaryContact.lastContacted) > new Date(primaryContact.lastContacted)) {
          primaryContact.lastContacted = secondaryContact.lastContacted
        }
      }
      
      const secondaryTimelines = timelines.value.filter(t => t.contactId === secondaryId)
      secondaryTimelines.forEach(timeline => {
        timeline.contactId = primaryId
      })
      
      deleteContact(secondaryId)
    }
  })
  
  updateContact(primaryId, primaryContact)
  saveToStorage(STORAGE_KEYS.TIMELINES, timelines.value)
  
  return true
}

export function useContactStore() {
  return {
    contacts,
    groups,
    tags,
    timelines,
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
    
    addToTrash,
    restoreFromTrash,
    emptyTrash,
    
    getStatistics,
    batchDeleteContacts,
    batchChangeGroup,
    
    exportContactsToCSV,
    importContactsFromCSV,
    
    checkDuplicateContacts,
    mergeContacts
  }
}
