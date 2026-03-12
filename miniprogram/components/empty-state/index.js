/**
 * empty-state 空状态组件
 * 根据类型显示不同的占位图标和提示信息
 */
const TYPE_CONFIG = Object.freeze({
  'no-posts': Object.freeze({
    icon: '\uD83D\uDCDD',
    defaultMessage: '还没有帖子，快来发第一条吧'
  }),
  'no-comments': Object.freeze({
    icon: '\uD83D\uDCAC',
    defaultMessage: '还没有评论，来抢沙发吧'
  }),
  'no-results': Object.freeze({
    icon: '\uD83D\uDD0D',
    defaultMessage: '没有找到相关内容'
  }),
  'no-notifications': Object.freeze({
    icon: '\uD83D\uDD14',
    defaultMessage: '暂无新通知'
  }),
  'no-collections': Object.freeze({
    icon: '\u2B50',
    defaultMessage: '还没有收藏内容'
  })
})

const DEFAULT_CONFIG = Object.freeze({
  icon: '\uD83D\uDCE6',
  defaultMessage: '暂无内容'
})

Component({
  properties: {
    type: {
      type: String,
      value: 'no-posts'
    },
    message: {
      type: String,
      value: ''
    }
  },

  data: {
    icon: '',
    displayMessage: ''
  },

  observers: {
    'type, message': function observeTypeMessage(type, message) {
      const config = TYPE_CONFIG[type] || DEFAULT_CONFIG
      this.setData({
        icon: config.icon,
        displayMessage: message || config.defaultMessage
      })
    }
  }
})
