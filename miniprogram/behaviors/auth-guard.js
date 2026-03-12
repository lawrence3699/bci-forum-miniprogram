/**
 * 鉴权守卫纯逻辑函数
 * 检查登录状态和角色权限
 * 所有函数为纯函数，不调用 wx API
 */
const { ROLES, ROUTES } = require('../config/constants')

/**
 * 判断是否已登录
 */
function isLoggedIn(globalData) {
  if (!globalData) {
    return false
  }
  return globalData.userInfo != null
}

/**
 * 判断是否为管理员
 */
function isAdmin(userInfo) {
  if (!userInfo) {
    return false
  }
  return userInfo.role === ROLES.ADMIN
}

/**
 * 需要登录：返回 { allowed, redirectTo? }
 */
function requireAuth(globalData) {
  if (isLoggedIn(globalData)) {
    return { allowed: true }
  }
  return {
    allowed: false,
    redirectTo: ROUTES.PROFILE
  }
}

/**
 * 需要管理员权限：返回 { allowed }
 */
function requireAdmin(globalData) {
  if (!isLoggedIn(globalData)) {
    return { allowed: false, reason: '请先登录' }
  }
  if (!isAdmin(globalData.userInfo)) {
    return { allowed: false, reason: '需要管理员权限' }
  }
  return { allowed: true }
}

module.exports = {
  isLoggedIn: isLoggedIn,
  isAdmin: isAdmin,
  requireAuth: requireAuth,
  requireAdmin: requireAdmin
}
