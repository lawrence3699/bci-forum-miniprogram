/**
 * notification-dot 通知红点组件
 * count > 0 显示红点，count > 99 显示 "99+"
 */
Component({
  properties: {
    count: {
      type: Number,
      value: 0
    }
  },

  data: {
    visible: false,
    displayText: '',
    showCount: false
  },

  observers: {
    'count': function observeCount(count) {
      const safeCount = Math.max(0, Math.floor(count || 0))
      const visible = safeCount > 0
      const showCount = safeCount > 0
      const displayText = safeCount > 99 ? '99+' : String(safeCount)

      this.setData({ visible, displayText, showCount })
    }
  }
})
