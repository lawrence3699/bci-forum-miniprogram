/**
 * 主题配置
 * 设计 Token：色彩、间距、字号、圆角、阴影
 * 所有对象不可变
 */

const COLORS = Object.freeze({
  PRIMARY: '#2B6CB0',
  SECONDARY: '#319795',
  BACKGROUND: '#F7FAFC',
  CARD_BG: '#FFFFFF',
  TEXT_PRIMARY: '#1A202C',
  TEXT_SECONDARY: '#718096',
  DANGER: '#E53E3E',
  SUCCESS: '#38A169',
  WARNING: '#D69E2E',
  BORDER: '#E2E8F0'
})

const SPACING = Object.freeze({
  XS: 8,
  SM: 16,
  MD: 24,
  LG: 32,
  XL: 48,
  XXL: 64
})

const FONT_SIZES = Object.freeze({
  CAPTION_SM: 22,
  CAPTION: 24,
  BODY: 28,
  SUBTITLE: 32,
  TITLE: 36,
  HERO: 44
})

const BORDER_RADIUS = Object.freeze({
  SM: 8,
  MD: 16,
  LG: 24,
  PILL: 9999
})

const SHADOWS = Object.freeze({
  CARD: '0 2rpx 8rpx rgba(0, 0, 0, 0.08)',
  FLOAT: '0 4rpx 16rpx rgba(43, 108, 176, 0.3)',
  MODAL: '0 8rpx 32rpx rgba(0, 0, 0, 0.12)'
})

module.exports = {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS
}
