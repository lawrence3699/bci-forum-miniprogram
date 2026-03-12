/**
 * validation.js 单元测试
 * 验证所有输入校验函数正确工作
 */
const validation = require('../utils/validation')

describe('utils/validation', () => {
  describe('validatePostContent', () => {
    it('空字符串应返回失败', () => {
      const result = validation.validatePostContent('')
      expect(result.valid).toBe(false)
      expect(result.message).toBeDefined()
    })

    it('null/undefined 应返回失败', () => {
      expect(validation.validatePostContent(null).valid).toBe(false)
      expect(validation.validatePostContent(undefined).valid).toBe(false)
    })

    it('纯空白字符串应返回失败', () => {
      expect(validation.validatePostContent('   ').valid).toBe(false)
      expect(validation.validatePostContent('\n\t').valid).toBe(false)
    })

    it('正常内容应返回成功', () => {
      const result = validation.validatePostContent('这是一条正常的帖子内容')
      expect(result.valid).toBe(true)
    })

    it('超过2000字应返回失败', () => {
      const longText = '测'.repeat(2001)
      const result = validation.validatePostContent(longText)
      expect(result.valid).toBe(false)
      expect(result.message).toContain('2000')
    })

    it('恰好2000字应返回成功', () => {
      const exactText = '测'.repeat(2000)
      expect(validation.validatePostContent(exactText).valid).toBe(true)
    })

    it('1个字符应返回成功', () => {
      expect(validation.validatePostContent('a').valid).toBe(true)
    })
  })

  describe('validateComment', () => {
    it('空字符串应返回失败', () => {
      expect(validation.validateComment('').valid).toBe(false)
    })

    it('null/undefined 应返回失败', () => {
      expect(validation.validateComment(null).valid).toBe(false)
      expect(validation.validateComment(undefined).valid).toBe(false)
    })

    it('纯空白应返回失败', () => {
      expect(validation.validateComment('   ').valid).toBe(false)
    })

    it('正常评论应返回成功', () => {
      expect(validation.validateComment('好文章！').valid).toBe(true)
    })

    it('超过500字应返回失败', () => {
      const longComment = '评'.repeat(501)
      expect(validation.validateComment(longComment).valid).toBe(false)
    })

    it('恰好500字应返回成功', () => {
      const exactComment = '评'.repeat(500)
      expect(validation.validateComment(exactComment).valid).toBe(true)
    })
  })

  describe('validateImageCount', () => {
    it('空数组应返回成功', () => {
      expect(validation.validateImageCount([]).valid).toBe(true)
    })

    it('null/undefined 应返回成功（无图片）', () => {
      expect(validation.validateImageCount(null).valid).toBe(true)
      expect(validation.validateImageCount(undefined).valid).toBe(true)
    })

    it('9张图片应返回成功', () => {
      const images = new Array(9).fill('cloud://image.png')
      expect(validation.validateImageCount(images).valid).toBe(true)
    })

    it('10张图片应返回失败', () => {
      const images = new Array(10).fill('cloud://image.png')
      expect(validation.validateImageCount(images).valid).toBe(false)
      expect(validation.validateImageCount(images).message).toContain('9')
    })

    it('非数组输入应返回失败', () => {
      expect(validation.validateImageCount('not array').valid).toBe(false)
    })
  })

  describe('validateCategory', () => {
    it('有效分类应返回成功', () => {
      expect(validation.validateCategory('bci-research').valid).toBe(true)
      expect(validation.validateCategory('epilepsy').valid).toBe(true)
      expect(validation.validateCategory('parkinsons').valid).toBe(true)
      expect(validation.validateCategory('stroke').valid).toBe(true)
      expect(validation.validateCategory('neural-prosthetics').valid).toBe(true)
      expect(validation.validateCategory('brain-health').valid).toBe(true)
      expect(validation.validateCategory('caregiver').valid).toBe(true)
    })

    it('无效分类应返回失败', () => {
      expect(validation.validateCategory('invalid-category').valid).toBe(false)
      expect(validation.validateCategory('').valid).toBe(false)
      expect(validation.validateCategory(null).valid).toBe(false)
    })
  })

  describe('validateNickname', () => {
    it('空字符串应返回失败', () => {
      expect(validation.validateNickname('').valid).toBe(false)
    })

    it('null/undefined 应返回失败', () => {
      expect(validation.validateNickname(null).valid).toBe(false)
      expect(validation.validateNickname(undefined).valid).toBe(false)
    })

    it('正常昵称应返回成功', () => {
      expect(validation.validateNickname('小明').valid).toBe(true)
    })

    it('超过20字符应返回失败', () => {
      const long = '名'.repeat(21)
      expect(validation.validateNickname(long).valid).toBe(false)
    })

    it('恰好20字符应返回成功', () => {
      const exact = '名'.repeat(20)
      expect(validation.validateNickname(exact).valid).toBe(true)
    })
  })

  describe('validateBio', () => {
    it('null/undefined 应返回成功（可选字段）', () => {
      expect(validation.validateBio(null).valid).toBe(true)
      expect(validation.validateBio(undefined).valid).toBe(true)
    })

    it('正常简介应返回成功', () => {
      expect(validation.validateBio('我是一个帕金森患者').valid).toBe(true)
    })

    it('超过200字应返回失败', () => {
      const long = '简'.repeat(201)
      expect(validation.validateBio(long).valid).toBe(false)
    })

    it('空字符串应返回成功', () => {
      expect(validation.validateBio('').valid).toBe(true)
    })
  })

  describe('sanitizeInput', () => {
    it('应去除首尾空白', () => {
      expect(validation.sanitizeInput('  hello  ')).toBe('hello')
    })

    it('应移除 HTML 标签', () => {
      expect(validation.sanitizeInput('<script>alert(1)</script>')).toBe('alert(1)')
    })

    it('null/undefined 应返回空字符串', () => {
      expect(validation.sanitizeInput(null)).toBe('')
      expect(validation.sanitizeInput(undefined)).toBe('')
    })

    it('正常文本不应被修改（除首尾空白外）', () => {
      expect(validation.sanitizeInput('正常的中文内容')).toBe('正常的中文内容')
    })

    it('应保留内部空格', () => {
      expect(validation.sanitizeInput('hello world')).toBe('hello world')
    })
  })
})
