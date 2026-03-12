/**
 * user-auth 云函数单元测试
 * 验证登录、个人资料更新、资料获取
 */
jest.mock('wx-server-sdk')

const cloud = require('wx-server-sdk')

let userAuth

beforeAll(() => {
  userAuth = require('../user-auth/index')
})

beforeEach(() => {
  jest.clearAllMocks()
  cloud.__resetCollections()
  cloud.__setMockContext({ OPENID: 'test-user-openid' })
  cloud.__setMockData([])
})

describe('user-auth', () => {
  describe('action 路由', () => {
    it('未知 action 应返回失败', async () => {
      const result = await userAuth.main({ action: 'unknown' })
      expect(result.success).toBe(false)
      expect(result.message).toContain('Unknown action')
    })
  })

  describe('login', () => {
    it('新用户应创建记录并返回', async () => {
      cloud.__setMockData([])
      const result = await userAuth.main({ action: 'login' })
      expect(result.success).toBe(true)
      expect(result.data).toBeDefined()
      expect(result.data.role).toBe('user')
    })

    it('已有用户应直接返回记录', async () => {
      const existingUser = {
        _id: 'existing-id',
        _openid: 'test-user-openid',
        nickName: '老用户',
        role: 'user'
      }
      cloud.__setMockData([existingUser])
      const result = await userAuth.main({ action: 'login' })
      expect(result.success).toBe(true)
      expect(result.data.nickName).toBe('老用户')
    })

    it('无 OPENID 应返回失败', async () => {
      cloud.__setMockContext({ OPENID: '' })
      const result = await userAuth.main({ action: 'login' })
      expect(result.success).toBe(false)
    })
  })

  describe('updateProfile', () => {
    it('nickName 过长应返回失败', async () => {
      const result = await userAuth.main({
        action: 'updateProfile',
        nickName: 'a'.repeat(21)
      })
      expect(result.success).toBe(false)
    })

    it('bio 过长应返回失败', async () => {
      const result = await userAuth.main({
        action: 'updateProfile',
        bio: 'a'.repeat(201)
      })
      expect(result.success).toBe(false)
    })

    it('nickName 非字符串应返回失败', async () => {
      const result = await userAuth.main({
        action: 'updateProfile',
        nickName: 12345
      })
      expect(result.success).toBe(false)
    })

    it('无有效字段应返回失败', async () => {
      const result = await userAuth.main({
        action: 'updateProfile'
      })
      expect(result.success).toBe(false)
      expect(result.message).toContain('No valid fields')
    })

    it('有效更新应返回成功', async () => {
      const updatedUser = {
        _id: 'user-id',
        _openid: 'test-user-openid',
        nickName: '新昵称'
      }
      cloud.__setMockData([updatedUser])
      const result = await userAuth.main({
        action: 'updateProfile',
        nickName: '新昵称'
      })
      expect(result.success).toBe(true)
    })
  })

  describe('getProfile', () => {
    it('用户不存在应返回失败', async () => {
      cloud.__setMockData([])
      const result = await userAuth.main({ action: 'getProfile' })
      expect(result.success).toBe(false)
    })

    it('用户存在应返回资料', async () => {
      const user = { _id: 'id', _openid: 'test-user-openid', nickName: '用户' }
      cloud.__setMockData([user])
      const result = await userAuth.main({ action: 'getProfile' })
      expect(result.success).toBe(true)
      expect(result.data.nickName).toBe('用户')
    })
  })
})
