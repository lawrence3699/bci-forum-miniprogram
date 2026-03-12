/**
 * api.js 单元测试
 * 验证云函数调用封装层的统一错误处理
 */

// Mock wx global before requiring api module
const mockCallFunction = jest.fn()

global.wx = {
  cloud: {
    callFunction: mockCallFunction
  },
  showToast: jest.fn()
}

const api = require('../config/api')

beforeEach(() => {
  jest.clearAllMocks()
})

describe('config/api', () => {
  describe('callFunction', () => {
    it('成功时应返回 result', async () => {
      mockCallFunction.mockImplementation(function (opts) {
        opts.success({ result: { data: { id: 1 } } })
      })

      const result = await api.callFunction('test-fn', { key: 'val' })
      expect(result).toEqual({ data: { id: 1 } })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'test-fn',
          data: { key: 'val' }
        })
      )
    })

    it('应复制 data 参数（不修改原对象）', async () => {
      const original = { key: 'val' }

      mockCallFunction.mockImplementation(function (opts) {
        opts.data.mutated = true
        opts.success({ result: { ok: true } })
      })

      await api.callFunction('test-fn', original)
      expect(original.mutated).toBeUndefined()
    })

    it('应用级错误（success=false）应 reject 并弹出错误', async () => {
      mockCallFunction.mockImplementation(function (opts) {
        opts.success({ result: { success: false, message: '帖子不存在' } })
      })

      await expect(api.callFunction('test-fn', {})).rejects.toBeDefined()
      expect(global.wx.showToast).toHaveBeenCalled()
    })

    it('网络错误应 reject 并弹出错误', async () => {
      mockCallFunction.mockImplementation(function (opts) {
        opts.fail({ errMsg: 'request:fail timeout' })
      })

      await expect(api.callFunction('test-fn', {})).rejects.toBeDefined()
      expect(global.wx.showToast).toHaveBeenCalled()
    })
  })

  describe('便捷方法', () => {
    beforeEach(() => {
      mockCallFunction.mockImplementation(function (opts) {
        opts.success({ result: { success: true } })
      })
    })

    it('userAuth 应调用 user-auth 云函数', async () => {
      await api.userAuth({ action: 'login' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'user-auth' })
      )
    })

    it('postCreate 应调用 post-create 云函数', async () => {
      await api.postCreate({ content: 'test' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'post-create' })
      )
    })

    it('postQuery 应调用 post-query 云函数', async () => {
      await api.postQuery({ action: 'list' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'post-query' })
      )
    })

    it('postAction 应调用 post-action 云函数', async () => {
      await api.postAction({ action: 'like' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'post-action' })
      )
    })

    it('commentManage 应调用 comment-manage 云函数', async () => {
      await api.commentManage({ action: 'list' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'comment-manage' })
      )
    })

    it('notificationSend 应调用 notification-send 云函数', async () => {
      await api.notificationSend({ action: 'list' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'notification-send' })
      )
    })

    it('newsFetch 应调用 news-fetch 云函数', async () => {
      await api.newsFetch({ action: 'list' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'news-fetch' })
      )
    })

    it('adminOps 应调用 admin-ops 云函数', async () => {
      await api.adminOps({ action: 'deletePost' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'admin-ops' })
      )
    })

    it('readCount 应调用 read-count 云函数', async () => {
      await api.readCount({ postId: 'p1' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'read-count' })
      )
    })

    it('contentModerate 应调用 content-moderate 云函数', async () => {
      await api.contentModerate({ content: 'test' })
      expect(mockCallFunction).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'content-moderate' })
      )
    })
  })
})
