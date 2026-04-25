import { ref } from 'vue'

export function validateContactForm(formData) {
  const errors = {}
  
  if (!formData.firstName && !formData.lastName) {
    errors.name = '请输入姓名（至少填写名字或姓氏）'
  }
  
  if (formData.email && !validateEmail(formData.email)) {
    errors.email = '请输入有效的邮箱地址'
  }
  
  if (formData.phone && !validatePhone(formData.phone)) {
    errors.phone = '请输入有效的电话号码'
  }
  
  if (formData.relationshipScore !== undefined) {
    if (formData.relationshipScore < 1 || formData.relationshipScore > 10) {
      errors.relationshipScore = '关系强度评分应在1-10之间'
    }
  }
  
  if (formData.birthday) {
    const date = new Date(formData.birthday)
    if (isNaN(date.getTime())) {
      errors.birthday = '请输入有效的日期格式'
    }
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  }
}

export function validateGroupForm(formData) {
  const errors = {}
  
  if (!formData.name || formData.name.trim() === '') {
    errors.name = '请输入分组名称'
  } else if (formData.name.length > 50) {
    errors.name = '分组名称不能超过50个字符'
  }
  
  if (formData.color && !validateColor(formData.color)) {
    errors.color = '请输入有效的颜色值'
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  }
}

export function validateTagForm(formData) {
  const errors = {}
  
  if (!formData.name || formData.name.trim() === '') {
    errors.name = '请输入标签名称'
  } else if (formData.name.length > 30) {
    errors.name = '标签名称不能超过30个字符'
  }
  
  if (formData.color && !validateColor(formData.color)) {
    errors.color = '请输入有效的颜色值'
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  }
}

export function validateTimelineForm(formData) {
  const errors = {}
  
  const validTypes = ['call', 'email', 'meeting', 'note']
  if (!formData.type || !validTypes.includes(formData.type)) {
    errors.type = '请选择有效的互动类型'
  }
  
  if (!formData.content || formData.content.trim() === '') {
    errors.content = '请输入互动内容'
  } else if (formData.content.length > 2000) {
    errors.content = '互动内容不能超过2000个字符'
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  }
}

function validateEmail(email) {
  if (!email) return true
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

function validatePhone(phone) {
  if (!phone) return true
  const phoneRegex = /^[\d\s\-\+\(\)]{7,20}$/
  return phoneRegex.test(phone)
}

function validateColor(color) {
  if (!color) return true
  const hexRegex = /^#([0-9A-Fa-f]{3}){1,2}$/
  const rgbRegex = /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/
  const rgbaRegex = /^rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*[\d.]+\s*\)$/
  
  return hexRegex.test(color) || rgbRegex.test(color) || rgbaRegex.test(color)
}

export function useFormValidation(validateFn) {
  const errors = ref({})
  const touched = ref({})
  
  const validate = (data) => {
    const result = validateFn(data)
    errors.value = result.errors
    return result.isValid
  }
  
  const setFieldTouched = (field) => {
    touched.value[field] = true
  }
  
  const resetValidation = () => {
    errors.value = {}
    touched.value = {}
  }
  
  const getFieldError = (field) => {
    return touched.value[field] ? errors.value[field] : null
  }
  
  return {
    errors,
    touched,
    validate,
    setFieldTouched,
    resetValidation,
    getFieldError
  }
}
