/**
 * error-handler.js 单元测试
 * 验证错误处理函数
 */

// Mock wx 全局对象
global.wx = {
  showToast: jest.fn(),
  showModal: jest.fn()
}

const errorHandler = require('../utils/error-handler')

describe('utils/error-handler', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('getErrorMessage', () => {
    it('网络错误应返回友好提示', () => {
      const msg = errorHandler.getErrorMessage({ errCode: -1 })
      expect(msg).toContain('网络')
    })

    it('超时错误应返回友好提示', () => {
      const msg = errorHandler.getErrorMessage({ errCode: -100 })
      expect(msg).toContain('超时')
    })

    it('云函数错误应返回友好提示', () => {
      const msg = errorHandler.getErrorMessage({ errMsg: 'cloud function error' })
      expect(typeof msg).toBe('string')
      expect(msg.length).toBeGreaterThan(0)
    })

    it('未知错误应返回通用提示', () => {
      const msg = errorHandler.getErrorMessage({})
      expect(typeof msg).toBe('string')
      expect(msg.length).toBeGreaterThan(0)
    })

    it('null 应返回通用提示', () => {
      const msg = errorHandler.getErrorMessage(null)
      expect(typeof msg).toBe('string')
    })
  })

  describe('showError', () => {
    it('应调用 wx.showToast 显示错误', () => {
      errorHandler.showError('出错了')
      expect(wx.showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: '出错了',
          icon: 'none'
        })
      )
    })

    it('空消息应使用默认文案', () => {
      errorHandler.showError('')
      expect(wx.showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          icon: 'none'
        })
      )
      const callArg = wx.showToast.mock.calls[0][0]
      expect(callArg.title.length).toBeGreaterThan(0)
    })
  })

  describe('showSuccess', () => {
    it('应调用 wx.showToast 显示成功', () => {
      errorHandler.showSuccess('操作成功')
      expect(wx.showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: '操作成功',
          icon: 'success'
        })
      )
    })
  })

  describe('handleCloudError', () => {
    it('应返回处理后的错误信息对象', () => {
      const result = errorHandler.handleCloudError({ errCode: -1, errMsg: 'network error' })
      expect(result).toHaveProperty('message')
      expect(result).toHaveProperty('originalError')
      expect(typeof result.message).toBe('string')
    })

    it('应保留原始错误信息', () => {
      const err = { errCode: -1, errMsg: 'fail' }
      const result = errorHandler.handleCloudError(err)
      expect(result.originalError).toEqual(err)
    })
  })
})
