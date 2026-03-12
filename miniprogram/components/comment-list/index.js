/**
 * comment-list 评论列表组件
 * 显示评论列表，支持加载骨架屏和回复操作
 */
const { formatRelativeTime } = require('../../utils/date')

Component({
  properties: {
    comments: {
      type: Array,
      value: []
    },
    loading: {
      type: Boolean,
      value: false
    }
  },

  data: {
    skeletonItems: [1, 2, 3],
    formattedComments: []
  },

  observers: {
    'comments': function observeComments(comments) {
      if (!comments) return
      const formatted = comments.map(function (c) {
        return Object.assign({}, c, {
          timeText: formatRelativeTime(c.createdAt)
        })
      })
      this.setData({ formattedComments: formatted })
    }
  },

  methods: {
    onTapReply(e) {
      const { comment } = e.currentTarget.dataset
      this.triggerEvent('reply', { comment })
    }
  }
})
