/**
 * category-pill 分类标签组件
 * 彩色圆形标签，颜色来自 constants.js
 */
const { CATEGORIES, DEFAULT_CATEGORY } = require('../../config/constants')

Component({
  properties: {
    category: {
      type: String,
      value: ''
    },
    size: {
      type: String,
      value: 'normal'
    }
  },

  data: {
    name: '',
    color: '',
    bgColor: ''
  },

  observers: {
    'category': function observeCategory(categoryKey) {
      const cat = CATEGORIES[categoryKey] || DEFAULT_CATEGORY
      this.setData({
        name: cat.name,
        color: cat.color,
        bgColor: this._hexToRgba(cat.color, 0.1)
      })
    }
  },

  methods: {
    _hexToRgba(hex, alpha) {
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      return `rgba(${r}, ${g}, ${b}, ${alpha})`
    },

    onTap() {
      this.triggerEvent('tap', {
        category: this.properties.category
      })
    }
  }
})
