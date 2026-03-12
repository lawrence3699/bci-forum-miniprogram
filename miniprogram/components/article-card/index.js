/**
 * article-card 文章卡片组件
 * 水平布局：左侧标题/来源/日期，右侧缩略图
 */
const { formatDate } = require('../../utils/date')

Component({
  properties: {
    article: {
      type: Object,
      value: {}
    }
  },

  data: {
    formattedDate: ''
  },

  observers: {
    'article': function observeArticle(article) {
      if (!article || !article._id) return
      const formattedDate = formatDate(article.publishedAt || article.createdAt)
      this.setData({ formattedDate: formattedDate })
    }
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { article: this.properties.article })
    }
  }
})
