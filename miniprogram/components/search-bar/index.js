/**
 * search-bar 搜索栏组件
 * 搜索图标 + 输入框 + 清除按钮
 */
Component({
  properties: {
    value: {
      type: String,
      value: ''
    },
    placeholder: {
      type: String,
      value: '搜索帖子、文章...'
    }
  },

  data: {
    inputValue: ''
  },

  observers: {
    'value': function observeValue(val) {
      this.setData({ inputValue: val })
    }
  },

  methods: {
    onInput(e) {
      this.setData({ inputValue: e.detail.value })
      this.triggerEvent('change', { value: e.detail.value })
    },

    onConfirm() {
      const value = this.data.inputValue.trim()
      if (!value) return
      this.triggerEvent('search', { value })
    },

    onClear() {
      this.setData({ inputValue: '' })
      this.triggerEvent('clear')
    },

    onFocus() {
      this.triggerEvent('focus')
    }
  }
})
