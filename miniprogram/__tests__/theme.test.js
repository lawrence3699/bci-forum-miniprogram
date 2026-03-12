/**
 * theme.js 单元测试
 * 验证主题配置正确且不可变
 */
const theme = require('../config/theme')

describe('config/theme', () => {
  describe('COLORS', () => {
    it('应定义主色', () => {
      expect(theme.COLORS.PRIMARY).toBe('#2B6CB0')
    })

    it('应定义辅色', () => {
      expect(theme.COLORS.SECONDARY).toBe('#319795')
    })

    it('应定义背景色', () => {
      expect(theme.COLORS.BACKGROUND).toBe('#F7FAFC')
    })

    it('应定义卡片背景', () => {
      expect(theme.COLORS.CARD_BG).toBe('#FFFFFF')
    })

    it('应定义文字色', () => {
      expect(theme.COLORS.TEXT_PRIMARY).toBe('#1A202C')
      expect(theme.COLORS.TEXT_SECONDARY).toBe('#718096')
    })

    it('应定义功能色', () => {
      expect(theme.COLORS.DANGER).toBe('#E53E3E')
      expect(theme.COLORS.SUCCESS).toBe('#38A169')
      expect(theme.COLORS.WARNING).toBe('#D69E2E')
    })

    it('应定义分割线色', () => {
      expect(theme.COLORS.BORDER).toBe('#E2E8F0')
    })

    it('COLORS 对象应不可变', () => {
      theme.COLORS.PRIMARY = '#000000'
      expect(theme.COLORS.PRIMARY).toBe('#2B6CB0')
    })
  })

  describe('SPACING', () => {
    it('应定义间距梯度', () => {
      expect(theme.SPACING.XS).toBe(8)
      expect(theme.SPACING.SM).toBe(16)
      expect(theme.SPACING.MD).toBe(24)
      expect(theme.SPACING.LG).toBe(32)
      expect(theme.SPACING.XL).toBe(48)
      expect(theme.SPACING.XXL).toBe(64)
    })

    it('SPACING 对象应不可变', () => {
      theme.SPACING.XS = 999
      expect(theme.SPACING.XS).toBe(8)
    })
  })

  describe('FONT_SIZES', () => {
    it('应定义字号梯度', () => {
      expect(theme.FONT_SIZES.CAPTION_SM).toBe(22)
      expect(theme.FONT_SIZES.CAPTION).toBe(24)
      expect(theme.FONT_SIZES.BODY).toBe(28)
      expect(theme.FONT_SIZES.SUBTITLE).toBe(32)
      expect(theme.FONT_SIZES.TITLE).toBe(36)
      expect(theme.FONT_SIZES.HERO).toBe(44)
    })
  })

  describe('BORDER_RADIUS', () => {
    it('应定义圆角梯度', () => {
      expect(theme.BORDER_RADIUS.SM).toBe(8)
      expect(theme.BORDER_RADIUS.MD).toBe(16)
      expect(theme.BORDER_RADIUS.LG).toBe(24)
      expect(theme.BORDER_RADIUS.PILL).toBe(9999)
    })
  })

  describe('SHADOWS', () => {
    it('应定义阴影', () => {
      expect(typeof theme.SHADOWS.CARD).toBe('string')
      expect(typeof theme.SHADOWS.FLOAT).toBe('string')
      expect(typeof theme.SHADOWS.MODAL).toBe('string')
    })
  })
})
