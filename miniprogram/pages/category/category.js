/**
 * 分类页 — 按分类查看帖子列表
 * 动态标题 + 分类描述 + 游标分页 + 下拉刷新
 */
const { CATEGORIES, CLOUD_FUNCTIONS, ROUTES, LIMITS, DEFAULT_CATEGORY } = require('../../config/constants')
const { callFunction } = require('../../config/api')

Page({
  data: {
    categoryKey: '',
    categoryName: '',
    categoryDescription: '',
    categoryColor: '',
    posts: [],
    loading: true,
    loadingMore: false,
    hasMore: true,
    nextCursor: null,
    isEmpty: false
  },

  onLoad: function (options) {
    const key = (options && options.key) || ''
    const category = CATEGORIES[key] || DEFAULT_CATEGORY

    this.setData({
      categoryKey: key,
      categoryName: category.name || DEFAULT_CATEGORY.name,
      categoryDescription: category.description || '',
      categoryColor: category.color || DEFAULT_CATEGORY.color
    })

    wx.setNavigationBarTitle({ title: category.name || DEFAULT_CATEGORY.name })

    this._loadPosts(true)
  },

  onPullDownRefresh: function () {
    this._loadPosts(true)
  },

  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loadingMore) {
      this._loadPosts(false)
    }
  },

  onShareAppMessage: function () {
    return {
      title: this.data.categoryName + ' - BCI 脑健康论坛',
      path: ROUTES.CATEGORY + '?key=' + this.data.categoryKey
    }
  },

  /**
   * 加载帖子列表
   * @param {boolean} isRefresh 是否重新加载
   */
  _loadPosts: function (isRefresh) {
    const self = this

    if (isRefresh) {
      self.setData({ loading: true, nextCursor: null })
    } else {
      self.setData({ loadingMore: true })
    }

    const params = {
      action: 'list',
      category: self.data.categoryKey,
      pageSize: LIMITS.PAGE_SIZE
    }

    if (!isRefresh && self.data.nextCursor) {
      params.cursor = self.data.nextCursor
    }

    callFunction(CLOUD_FUNCTIONS.POST_QUERY, params)
      .then(function (result) {
        const newPosts = (result.data && result.data.posts) || []
        const allPosts = isRefresh
          ? newPosts
          : self.data.posts.concat(newPosts)

        self.setData({
          posts: allPosts,
          nextCursor: (result.data && result.data.nextCursor) || null,
          hasMore: (result.data && result.data.hasMore) || false,
          loading: false,
          loadingMore: false,
          isEmpty: allPosts.length === 0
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
   * 点击帖子卡片 → 跳转详情
   */
  onPostTap: function (e) {
    const post = e.detail && e.detail.post
    if (!post) {
      return
    }
    wx.navigateTo({
      url: ROUTES.POST_DETAIL + '?id=' + post._id
    })
  },

  /**
   * 点赞
   */
  onPostLike: function (e) {
    const post = e.detail && e.detail.post
    if (!post) {
      return
    }
    const self = this

    callFunction(CLOUD_FUNCTIONS.POST_ACTION, {
      action: 'like',
      postId: post._id
    }).then(function (result) {
      const updatedPosts = self.data.posts.map(function (p) {
        if (p._id !== post._id) {
          return p
        }
        const delta = result.data.isLiked ? 1 : -1
        return Object.assign({}, p, {
          isLiked: result.data.isLiked,
          likeCount: Math.max(0, (p.likeCount || 0) + delta)
        })
      })
      self.setData({ posts: updatedPosts })
    })
  },

  /**
   * 评论 → 跳转详情页
   */
  onPostComment: function (e) {
    const post = e.detail && e.detail.post
    if (!post) {
      return
    }
    wx.navigateTo({
      url: ROUTES.POST_DETAIL + '?id=' + post._id + '&focus=comment'
    })
  }
})
