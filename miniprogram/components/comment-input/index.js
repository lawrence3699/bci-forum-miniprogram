/**
 * comment-input 评论输入框组件
 * 底部固定输入栏，支持提交和关闭
 */
const { LIMITS } = require('../../config/constants')

Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    },
    placeholder: {
      type: String,
      value: '写下你的评论...'
    }
  },

  data: {
    content: '',
    isFocused: false,
    maxLength: LIMITS.COMMENT_MAX
  },

  observers: {
    'visible': function observeVisible(visible) {
      if (visible) {
        this.setData({ isFocused: true })
      } else {
        this.setData({ content: '', isFocused: false })
      }
    }
  },

  methods: {
    onInput(e) {
      this.setData({ content: e.detail.value })
    },

    onFocus() {
      this.setData({ isFocused: true })
    },

    onBlur() {
      this.setData({ isFocused: false })
    },

    onSubmit() {
      const content = this.data.content.trim()
      if (!content) return
      if (content.length > LIMITS.COMMENT_MAX) {
        wx.showToast({ title: '评论内容过长', icon: 'none' })
        return
      }

      this.triggerEvent('submit', { content })
      this.setData({ content: '' })
    },

    onClose() {
      this.setData({ content: '', isFocused: false })
      this.triggerEvent('close')
    },

    onTapMask() {
      this.onClose()
    }
  }
})
