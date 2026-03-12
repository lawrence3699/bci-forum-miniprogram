/**
 * admin-ops 云函数单元测试
 * 验证管理员权限检查和各管理操作
 */
jest.mock('wx-server-sdk')

const cloud = require('wx-server-sdk')

let adminOps

beforeAll(() => {
  adminOps = require('../admin-ops/index')
})

beforeEach(() => {
  jest.clearAllMocks()
  cloud.__resetCollections()
  cloud.__setMockContext({ OPENID: 'admin-openid' })
})

describe('admin-ops', () => {
  describe('权限验证', () => {
    it('非管理员应拒绝所有操作', async () => {
      cloud.__setMockData([])
      const result = await adminOps.main({ action: 'deletePost', postId: 'p1' })
      expect(result.success).toBe(false)
      expect(result.message).toContain('管理员权限')
    })

    it('管理员用户应可执行操作', async () => {
      const adminUser = { _id: 'a1', _openid: 'admin-openid', isAdmin: true }
      cloud.__setMockData([adminUser])
      const result = await adminOps.main({ action: 'hidePost', postId: 'p1' })
      expect(result.success).toBe(true)
    })
  })

  describe('未知 action', () => {
    it('应返回失败', async () => {
      const adminUser = { _id: 'a1', _openid: 'admin-openid', isAdmin: true }
      cloud.__setMockData([adminUser])
      const result = await adminOps.main({ action: 'unknown' })
      expect(result.success).toBe(false)
      expect(result.message).toContain('未知操作')
    })
  })

  describe('deletePost', () => {
    it('缺少 postId 应返回失败', async () => {
      const adminUser = { _id: 'a1', _openid: 'admin-openid', isAdmin: true }
      cloud.__setMockData([adminUser])
      const result = await adminOps.main({ action: 'deletePost' })
      expect(result.success).toBe(false)
      expect(result.message).toContain('帖子ID')
    })
  })

  describe('banUser', () => {
    it('缺少 targetOpenId 应返回失败', async () => {
      const adminUser = { _id: 'a1', _openid: 'admin-openid', isAdmin: true }
      cloud.__setMockData([adminUser])
      const result = await adminOps.main({ action: 'banUser' })
      expect(result.success).toBe(false)
      expect(result.message).toContain('目标用户ID')
    })
  })

  describe('reviewReport', () => {
    it('无效状态应返回失败', async () => {
      const adminUser = { _id: 'a1', _openid: 'admin-openid', isAdmin: true }
      cloud.__setMockData([adminUser])
      const result = await adminOps.main({
        action: 'reviewReport',
        reportId: 'r1',
        status: 'invalid'
      })
      expect(result.success).toBe(false)
    })

    it('缺少 reportId 应返回失败', async () => {
      const adminUser = { _id: 'a1', _openid: 'admin-openid', isAdmin: true }
      cloud.__setMockData([adminUser])
      const result = await adminOps.main({ action: 'reviewReport', status: 'reviewed' })
      expect(result.success).toBe(false)
    })
  })

  describe('setAdmin', () => {
    it('缺少 targetOpenId 应返回失败', async () => {
      const adminUser = { _id: 'a1', _openid: 'admin-openid', isAdmin: true }
      cloud.__setMockData([adminUser])
      const result = await adminOps.main({ action: 'setAdmin' })
      expect(result.success).toBe(false)
    })
  })
})
