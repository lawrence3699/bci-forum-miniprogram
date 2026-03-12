/**
 * 资讯页 — 新闻文章列表（Tab 页）
 * 下拉刷新 + 触底加载更多 + 骨架屏 / 空状态
 */
const { CLOUD_FUNCTIONS, ROUTES, LIMITS } = require('../../config/constants')
const { callFunction } = require('../../config/api')

Page({
  data: {
    articles: [],
    loading: true,
    loadingMore: false,
    hasMore: true,
    pageNum: 1,
    isEmpty: false
  },

  onLoad: function () {
    this._loadArticles(true)
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
  },

  onPullDownRefresh: function () {
    this._loadArticles(true)
  },

  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loadingMore) {
      this._loadArticles(false)
    }
  },

  onShareAppMessage: function () {
    return {
      title: 'BCI 脑健康资讯',
      path: ROUTES.NEWS
    }
  },

  /**
   * 加载文章列表
   * @param {boolean} isRefresh 是否重新加载
   */
  _loadArticles: function (isRefresh) {
    const self = this
    const nextPage = isRefresh ? 1 : self.data.pageNum + 1

    if (isRefresh) {
      self.setData({ loading: true, pageNum: 1 })
    } else {
      self.setData({ loadingMore: true })
    }

    callFunction(CLOUD_FUNCTIONS.NEWS_FETCH, {
      action: 'list',
      pageNum: nextPage,
      pageSize: LIMITS.PAGE_SIZE
    })
      .then(function (result) {
        const newArticles = (result.data && result.data.articles) || []
        const allArticles = isRefresh
          ? newArticles
          : self.data.articles.concat(newArticles)

        self.setData({
          articles: allArticles,
          pageNum: nextPage,
          hasMore: newArticles.length >= LIMITS.PAGE_SIZE,
          loading: false,
          loadingMore: false,
          isEmpty: allArticles.length === 0
        })

        if (isRefresh) {
          wx.stopPullDownRefresh()
        }
      })
      .catch(function () {
        self.setData({ loading: false, loadingMore: false })
        if (isRefresh) {
          wx.stopPullDownRefresh()
        }
      })
  },

  /**
   * 点击文章卡片 → 跳转详情页
   */
  onArticleTap: function (e) {
    const articleId = e.currentTarget.dataset.id
    if (!articleId) {
      return
    }
    wx.navigateTo({
      url: ROUTES.ARTICLE_DETAIL + '?id=' + articleId
    })
  }
})
