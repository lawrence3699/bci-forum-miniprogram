/**
 * post-create 云函数单元测试
 * 验证输入校验、速率限制、内容审核
 */
jest.mock('wx-server-sdk')

const cloud = require('wx-server-sdk')

// post-create requires cloud at module level; re-require after mock
let postCreate

beforeAll(() => {
  postCreate = require('../post-create/index')
})

beforeEach(() => {
  jest.clearAllMocks()
  cloud.__resetCollections()
  cloud.__setMockContext({ OPENID: 'test-user-openid' })
  cloud.__setMockData([])
  cloud.__setMockCount(0)
  cloud.__setMockMsgSecCheck({ result: { suggest: 'pass' } })
})

describe('post-create', () => {
  const validEvent = {
    content: '这是一篇关于脑机接口的帖子',
    category: 'bci-research',
    images: [],
    authorName: '测试用户',
    authorAvatar: 'https://example.com/avatar.png'
  }

  describe('OPENID 验证', () => {
    it('无 OPENID 应返回失败', async () => {
      cloud.__setMockContext({ OPENID: '' })
      const result = await postCreate.main(validEvent)
      expect(result.success).toBe(false)
      expect(result.message).toContain('OPENID')
    })
  })

  describe('输入校验', () => {
    it('空内容应返回失败', async () => {
      const result = await postCreate.main({ ...validEvent, content: '' })
      expect(result.success).toBe(false)
    })

    it('内容过长应返回失败', async () => {
      const longContent = 'a'.repeat(2001)
      const result = await postCreate.main({ ...validEvent, content: longContent })
      expect(result.success).toBe(false)
    })

    it('无效分类应返回失败', async () => {
      const result = await postCreate.main({ ...validEvent, category: 'invalid' })
      expect(result.success).toBe(false)
    })

    it('图片数量超限应返回失败', async () => {
      const tooManyImages = Array(10).fill('https://img.com/1.jpg')
      const result = await postCreate.main({ ...validEvent, images: tooManyImages })
      expect(result.success).toBe(false)
    })

    it('图片非数组应返回失败', async () => {
      const result = await postCreate.main({ ...validEvent, images: 'not-array' })
      expect(result.success).toBe(false)
    })

    it('图片含空字符串应返回失败', async () => {
      const result = await postCreate.main({ ...validEvent, images: ['valid.jpg', ''] })
      expect(result.success).toBe(false)
    })
  })

  describe('速率限制', () => {
    it('超过每小时限额应返回失败', async () => {
      cloud.__setMockCount(10)
      const result = await postCreate.main(validEvent)
      expect(result.success).toBe(false)
      expect(result.message).toContain('Rate limit')
    })
  })

  describe('内容审核', () => {
    it('审核不通过应返回失败', async () => {
      cloud.__setMockCount(0)
      cloud.__setMockMsgSecCheck({ result: { suggest: 'risky' } })
      const result = await postCreate.main(validEvent)
      expect(result.success).toBe(false)
      expect(result.message).toContain('moderation')
    })
  })

  describe('成功创建', () => {
    it('有效输入应成功创建帖子', async () => {
      cloud.__setMockCount(0)
      const result = await postCreate.main(validEvent)
      expect(result.success).toBe(true)
      expect(result.data).toBeDefined()
      expect(result.data.content).toBe(validEvent.content)
      expect(result.data.category).toBe(validEvent.category)
      expect(result.data._id).toBeDefined()
    })

    it('无图片时 images 应为空数组', async () => {
      cloud.__setMockCount(0)
      const result = await postCreate.main({ ...validEvent, images: undefined })
      expect(result.success).toBe(true)
      expect(result.data.images).toEqual([])
    })
  })
})
