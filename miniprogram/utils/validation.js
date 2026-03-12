/**
 * 输入校验工具函数
 * 所有函数为纯函数，返回 { valid: boolean, message?: string }
 */
const { CATEGORIES, LIMITS } = require('../config/constants')

/**
 * 创建校验结果对象（不可变）
 */
function result(valid, message) {
  return Object.freeze({ valid, message: message || '' })
}

/**
 * 校验帖子内容
 */
function validatePostContent(text) {
  if (text == null || typeof text !== 'string') {
    return result(false, '内容不能为空')
  }
  const trimmed = text.trim()
  if (trimmed.length === 0) {
    return result(false, '内容不能为空')
  }
  if (trimmed.length > LIMITS.POST_CONTENT_MAX) {
    return result(false, '内容不能超过' + LIMITS.POST_CONTENT_MAX + '字')
  }
  return result(true)
}

/**
 * 校验评论内容
 */
function validateComment(text) {
  if (text == null || typeof text !== 'string') {
    return result(false, '评论不能为空')
  }
  const trimmed = text.trim()
  if (trimmed.length === 0) {
    return result(false, '评论不能为空')
  }
  if (trimmed.length > LIMITS.COMMENT_MAX) {
    return result(false, '评论不能超过' + LIMITS.COMMENT_MAX + '字')
  }
  return result(true)
}

/**
 * 校验图片数量
 */
function validateImageCount(images) {
  if (images == null) {
    return result(true)
  }
  if (!Array.isArray(images)) {
    return result(false, '图片列表格式错误')
  }
  if (images.length > LIMITS.IMAGE_MAX_COUNT) {
    return result(false, '图片不能超过' + LIMITS.IMAGE_MAX_COUNT + '张')
  }
  return result(true)
}

/**
 * 校验分类是否有效
 */
function validateCategory(category) {
  if (category == null || typeof category !== 'string') {
    return result(false, '请选择分类')
  }
  if (!CATEGORIES[category]) {
    return result(false, '无效的分类')
  }
  return result(true)
}

/**
 * 校验昵称
 */
function validateNickname(name) {
  if (name == null || typeof name !== 'string') {
    return result(false, '昵称不能为空')
  }
  const trimmed = name.trim()
  if (trimmed.length === 0) {
    return result(false, '昵称不能为空')
  }
  if (trimmed.length > LIMITS.NICKNAME_MAX) {
    return result(false, '昵称不能超过' + LIMITS.NICKNAME_MAX + '个字符')
  }
  return result(true)
}

/**
 * 校验个人简介
 */
function validateBio(bio) {
  if (bio == null || typeof bio !== 'string') {
    return result(true)
  }
  if (bio.length > LIMITS.BIO_MAX) {
    return result(false, '简介不能超过' + LIMITS.BIO_MAX + '字')
  }
  return result(true)
}

/**
 * 清理用户输入：去除首尾空白、移除 HTML 标签
 */
function sanitizeInput(text) {
  if (text == null) {
    return ''
  }
  return String(text).replace(/<[^>]*>/g, '').trim()
}

module.exports = {
  validatePostContent,
  validateComment,
  validateImageCount,
  validateCategory,
  validateNickname,
  validateBio,
  sanitizeInput
}
