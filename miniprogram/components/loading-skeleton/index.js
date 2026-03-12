/**
 * loading-skeleton 加载骨架屏组件
 * 支持 post / article / comment 三种类型
 */
Component({
  properties: {
    type: {
      type: String,
      value: 'post'
    },
    count: {
      type: Number,
      value: 3
    }
  },

  data: {
    items: []
  },

  observers: {
    'count': function observeCount(count) {
      const safeCount = Math.max(1, Math.min(count, 10))
      const items = Array.from({ length: safeCount }, (_, i) => i)
      this.setData({ items })
    }
  }
})
