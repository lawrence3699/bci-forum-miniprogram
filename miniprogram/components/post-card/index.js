/**
 * post-card 帖子卡片组件
 * 显示帖子摘要：作者信息、分类、内容预览、图片网格、操作栏
 */
const { CATEGORIES, DEFAULT_CATEGORY } = require('../../config/constants')
const { formatRelativeTime } = require('../../utils/date')

Component({
  properties: {
    post: {
      type: Object,
      value: {}
    }
  },

  computed: {},

  data: {
    categoryName: '',
    categoryColor: '',
    relativeTime: ''
  },

  observers: {
    'post': function observePost(post) {
      if (!post || !post._id) return

      const category = CATEGORIES[post.category] || DEFAULT_CATEGORY
      const relativeTime = formatRelativeTime(post.createdAt)

      this.setData({
        categoryName: category.name,
        categoryColor: category.color,
        relativeTime
      })
    }
  },

  methods: {
    onTapCard() {
      this.triggerEvent('tap', { post: this.properties.post })
    },

    onTapLike() {
      this.triggerEvent('like', { post: this.properties.post })
    },

    onTapCollect() {
      this.triggerEvent('collect', { post: this.properties.post })
    },

    onTapComment() {
      this.triggerEvent('comment', { post: this.properties.post })
    }
  }
})
