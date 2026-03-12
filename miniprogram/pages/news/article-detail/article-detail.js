/**
 * 文章详情页
 * 展示新闻资讯文章的完整内容
 */
const { CLOUD_FUNCTIONS } = require('../../../config/constants')
const { callFunction } = require('../../../config/api')
const { showError } = require('../../../utils/error-handler')
const { formatDate } = require('../../../utils/date')

Page({
  data: {
    articleId: '',
    article: null,
    loading: true,
    formattedDate: '',
    shareTitle: ''
  },

  onLoad: function (options) {
    if (!options || !options.id) {
      showError('文章不存在')
      wx.navigateBack()
      return
    }

    this.setData({ articleId: options.id })
    this._loadArticle()
  },

  onShareAppMessage: function () {
    return {
      title: this.data.shareTitle || 'BCI 脑健康资讯',
      path: '/pages/news/article-detail/article-detail?id=' + this.data.articleId
    }
  },

  /**
   * 加载文章详情
   */
  _loadArticle: function () {
    const self = this
    self.setData({ loading: true })

    callFunction(CLOUD_FUNCTIONS.NEWS_FETCH, {
      action: 'detail',
      articleId: self.data.articleId
    }).then(function (result) {
      const article = result.data || result
      if (!article) {
        showError('文章不存在或已被删除')
        self.setData({ loading: false })
        return
      }

      const dateText = formatDate(article.publishDate || article.createdAt)

      self.setData({
        article: Object.assign({}, article, {
          formattedDate: dateText
        }),
        formattedDate: dateText,
        shareTitle: article.title || 'BCI 脑健康资讯',
        loading: false
      })
    }).catch(function () {
      self.setData({ loading: false })
    })
  },

  /**
   * 分享按钮点击
   */
  onShareTap: function () {
    // 触发微信原生分享菜单无法通过 JS 直接调用
    // 使用 button open-type="share" 代替
  }
})
