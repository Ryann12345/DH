export function generateId() {
  return Date.now() + Math.random().toString(36).substr(2, 9)
}

export function formatDate(date, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return ''
  const d = new Date(date)
  
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const seconds = String(d.getSeconds()).padStart(2, '0')
  
  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds)
}

export function formatRelativeTime(date) {
  if (!date) return ''
  
  const now = new Date()
  const d = new Date(date)
  const diff = now - d
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const weeks = Math.floor(days / 7)
  const months = Math.floor(days / 30)
  const years = Math.floor(days / 365)
  
  if (years > 0) return `${years}年前`
  if (months > 0) return `${months}个月前`
  if (weeks > 0) return `${weeks}周前`
  if (days > 0) return `${days}天前`
  if (hours > 0) return `${hours}小时前`
  if (minutes > 0) return `${minutes}分钟前`
  return '刚刚'
}

export function parseCSV(csvContent) {
  if (!csvContent || typeof csvContent !== 'string') {
    return { headers: [], rows: [] }
  }
  
  const lines = csvContent.trim().split('\n')
  if (lines.length === 0) {
    return { headers: [], rows: [] }
  }
  
  const headers = parseCSVLine(lines[0])
  const rows = []
  
  for (let i = 1; i < lines.length; i++) {
    const row = parseCSVLine(lines[i])
    if (row.some(cell => cell.trim() !== '')) {
      rows.push(row)
    }
  }
  
  return { headers, rows }
}

function parseCSVLine(line) {
  const result = []
  let current = ''
  let inQuotes = false
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  
  result.push(current.trim())
  return result
}

export function exportToCSV(headers, rows, filename = 'export.csv') {
  if (!headers || !Array.isArray(headers) || headers.length === 0) {
    console.error('Invalid headers for CSV export')
    return false
  }
  
  if (!rows || !Array.isArray(rows)) {
    console.error('Invalid rows for CSV export')
    return false
  }
  
  const escapeCSV = (value) => {
    if (value === null || value === undefined) return ''
    const str = String(value)
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }
  
  const csvLines = []
  csvLines.push(headers.map(escapeCSV).join(','))
  
  rows.forEach(row => {
    if (Array.isArray(row)) {
      csvLines.push(row.map(escapeCSV).join(','))
    }
  })
  
  const csvContent = csvLines.join('\n')
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
  
  if (navigator.msSaveBlob) {
    navigator.msSaveBlob(blob, filename)
  } else {
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
  
  return true
}

export function findDuplicates(items, fields) {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return []
  }
  
  if (!fields || !Array.isArray(fields) || fields.length === 0) {
    return []
  }
  
  const duplicates = []
  const seen = new Map()
  
  items.forEach(item => {
    const key = fields.map(field => {
      const value = item[field]
      return value ? String(value).toLowerCase().trim() : ''
    }).join('|')
    
    if (key.trim() === '') return
    
    if (seen.has(key)) {
      const existingItem = seen.get(key)
      if (!duplicates.some(d => d.items.some(i => i.id === existingItem.id))) {
        duplicates.push({
          key,
          fields,
          items: [existingItem, item]
        })
      } else {
        const duplicateGroup = duplicates.find(d => d.items.some(i => i.id === existingItem.id))
        if (duplicateGroup && !duplicateGroup.items.some(i => i.id === item.id)) {
          duplicateGroup.items.push(item)
        }
      }
    } else {
      seen.set(key, item)
    }
  })
  
  return duplicates
}

export function validateEmail(email) {
  if (!email) return true
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validatePhone(phone) {
  if (!phone) return true
  const phoneRegex = /^[\d\s\-\+\(\)]+$/
  return phoneRegex.test(phone)
}

export function validateRequired(value) {
  return value !== null && value !== undefined && String(value).trim() !== ''
}

export function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

export function throttle(func, limit) {
  let inThrottle
  return function() {
    const args = arguments
    const context = this
    if (!inThrottle) {
      func.apply(context, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

export function getRelationshipScoreLabel(score) {
  if (score <= 2) return '很弱'
  if (score <= 4) return '较弱'
  if (score <= 6) return '一般'
  if (score <= 8) return '较好'
  return '很好'
}

export function getRelationshipScoreColor(score) {
  if (score <= 2) return '#dc3545'
  if (score <= 4) return '#fd7e14'
  if (score <= 6) return '#ffc107'
  if (score <= 8) return '#28a745'
  return '#17a2b8'
}

export function getTimelineTypeLabel(type) {
  const labels = {
    call: '电话',
    email: '邮件',
    meeting: '见面',
    note: '备注'
  }
  return labels[type] || type
}

export function getTimelineTypeIcon(type) {
  const icons = {
    call: '📞',
    email: '📧',
    meeting: '🤝',
    note: '📝'
  }
  return icons[type] || '📋'
}

export function getTimelineTypeColor(type) {
  const colors = {
    call: '#007bff',
    email: '#28a745',
    meeting: '#17a2b8',
    note: '#6c757d'
  }
  return colors[type] || '#6c757d'
}
