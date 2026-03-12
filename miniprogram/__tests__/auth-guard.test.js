/**
 * auth-guard behavior 单元测试
 * 测试登录状态检查的纯逻辑函数
 */
const authGuard = require('../behaviors/auth-guard')

describe('behaviors/auth-guard', () => {
  describe('isLoggedIn', () => {
    it('有 userInfo 时应返回 true', () => {
      const globalData = { userInfo: { nickName: '用户', avatarUrl: 'url' } }
      expect(authGuard.isLoggedIn(globalData)).toBe(true)
    })

    it('userInfo 为 null 时应返回 false', () => {
      expect(authGuard.isLoggedIn({ userInfo: null })).toBe(false)
    })

    it('userInfo 为 undefined 时应返回 false', () => {
      expect(authGuard.isLoggedIn({})).toBe(false)
    })

    it('globalData 为 null 时应返回 false', () => {
      expect(authGuard.isLoggedIn(null)).toBe(false)
    })
  })

  describe('isAdmin', () => {
    it('role 为 admin 时应返回 true', () => {
      const userInfo = { role: 'admin' }
      expect(authGuard.isAdmin(userInfo)).toBe(true)
    })

    it('role 为 user 时应返回 false', () => {
      const userInfo = { role: 'user' }
      expect(authGuard.isAdmin(userInfo)).toBe(false)
    })

    it('userInfo 为 null 时应返回 false', () => {
      expect(authGuard.isAdmin(null)).toBe(false)
    })

    it('无 role 字段时应返回 false', () => {
      expect(authGuard.isAdmin({})).toBe(false)
    })
  })

  describe('requireAuth', () => {
    it('已登录时应返回 { allowed: true }', () => {
      const globalData = { userInfo: { nickName: '用户' } }
      const result = authGuard.requireAuth(globalData)
      expect(result.allowed).toBe(true)
    })

    it('未登录时应返回 { allowed: false, redirectTo: ROUTES.PROFILE }', () => {
      const { ROUTES } = require('../config/constants')
      const result = authGuard.requireAuth({ userInfo: null })
      expect(result.allowed).toBe(false)
      expect(result.redirectTo).toBe(ROUTES.PROFILE)
    })
  })

  describe('requireAdmin', () => {
    it('管理员应返回 { allowed: true }', () => {
      const globalData = { userInfo: { role: 'admin' } }
      const result = authGuard.requireAdmin(globalData)
      expect(result.allowed).toBe(true)
    })

    it('普通用户应返回 { allowed: false }', () => {
      const globalData = { userInfo: { role: 'user' } }
      const result = authGuard.requireAdmin(globalData)
      expect(result.allowed).toBe(false)
    })

    it('未登录应返回 { allowed: false }', () => {
      const result = authGuard.requireAdmin({ userInfo: null })
      expect(result.allowed).toBe(false)
    })
  })
})
