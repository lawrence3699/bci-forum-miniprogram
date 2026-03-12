/**
 * date.js 单元测试
 * 验证日期格式化函数
 */
const dateUtils = require('../utils/date')

describe('utils/date', () => {
  describe('formatRelativeTime', () => {
    it('刚刚（60秒内）', () => {
      const now = new Date()
      const thirtySecsAgo = new Date(now.getTime() - 30 * 1000)
      expect(dateUtils.formatRelativeTime(thirtySecsAgo)).toBe('刚刚')
    })

    it('X分钟前', () => {
      const now = new Date()
      const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000)
      expect(dateUtils.formatRelativeTime(fiveMinAgo)).toBe('5分钟前')
    })

    it('X小时前', () => {
      const now = new Date()
      const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000)
      expect(dateUtils.formatRelativeTime(threeHoursAgo)).toBe('3小时前')
    })

    it('昨天', () => {
      const now = new Date()
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
      expect(dateUtils.formatRelativeTime(yesterday)).toBe('昨天')
    })

    it('X天前（2-7天）', () => {
      const now = new Date()
      const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)
      expect(dateUtils.formatRelativeTime(threeDaysAgo)).toBe('3天前')
    })

    it('超过7天显示日期', () => {
      const oldDate = new Date('2025-01-15T10:00:00')
      const result = dateUtils.formatRelativeTime(oldDate)
      expect(result).toBe('2025-01-15')
    })

    it('null/undefined 应返回空字符串', () => {
      expect(dateUtils.formatRelativeTime(null)).toBe('')
      expect(dateUtils.formatRelativeTime(undefined)).toBe('')
    })

    it('接受时间戳（数字）', () => {
      const now = new Date()
      const twoMinAgo = now.getTime() - 2 * 60 * 1000
      expect(dateUtils.formatRelativeTime(twoMinAgo)).toBe('2分钟前')
    })

    it('接受日期字符串', () => {
      const now = new Date()
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
      expect(dateUtils.formatRelativeTime(oneHourAgo.toISOString())).toBe('1小时前')
    })
  })

  describe('formatAbsoluteTime', () => {
    it('应格式化为 YYYY-MM-DD HH:mm', () => {
      const date = new Date('2025-03-15T09:05:00')
      expect(dateUtils.formatAbsoluteTime(date)).toBe('2025-03-15 09:05')
    })

    it('月份和日期应补零', () => {
      const date = new Date('2025-01-05T03:08:00')
      expect(dateUtils.formatAbsoluteTime(date)).toBe('2025-01-05 03:08')
    })

    it('null/undefined 应返回空字符串', () => {
      expect(dateUtils.formatAbsoluteTime(null)).toBe('')
    })
  })

  describe('formatDate', () => {
    it('应格式化为 YYYY-MM-DD', () => {
      const date = new Date('2025-06-01T12:00:00')
      expect(dateUtils.formatDate(date)).toBe('2025-06-01')
    })

    it('null 应返回空字符串', () => {
      expect(dateUtils.formatDate(null)).toBe('')
    })
  })
})
