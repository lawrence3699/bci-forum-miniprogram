/**
 * 动态页 — 帖子列表（首页 Tab）
 * 分类筛选 + 下拉刷新 + 触底加载更多
 */
const { CATEGORIES, CLOUD_FUNCTIONS, ROUTES } = require('../../config/constants')
const { callFunction } = require('../../config/api')

const categoryList = Object.keys(CATEGORIES).map(function (key) {
  return { key: key, name: CATEGORIES[key].name }
})

Page({
  data: {
    posts: [],
    categoryList: categoryList,
    selectedCategory: '',
    loading: true,
    loadingMore: false,
    hasMore: true,
    nextCursor: null,
    isEmpty: false
  },

  onLoad: function () {
    this._loadPosts(true)
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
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
      title: 'BCI 脑健康论坛',
      path: ROUTES.FEED
    }
  },

  /**
   * 加载帖子列表
   * @param {boolean} isRefresh 是否重新加载（重置游标）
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
      pageSize: 10
    }

    if (self.data.selectedCategory) {
      params.category = self.data.selectedCategory
    }

    if (!isRefresh && self.data.nextCursor) {
      params.cursor = self.data.nextCursor
    }

    callFunction(CLOUD_FUNCTIONS.POST_QUERY, params)
      .then(function (result) {
        const newPosts = result.data.posts || []
        const allPosts = isRefresh ? newPosts : self.data.posts.concat(newPosts)

        self.setData({
          posts: allPosts,
          nextCursor: result.data.nextCursor,
          hasMore: result.data.hasMore,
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
   * 分类筛选
   */
  onCategoryTap: function (e) {
    const category = e.currentTarget.dataset.category || ''
    const newCategory = category === this.data.selectedCategory ? '' : category
    this.setData({ selectedCategory: newCategory })
    this._loadPosts(true)
  },

  /**
   * 点击帖子卡片 → 跳转详情页
   */
  onPostTap: function (e) {
    const { post } = e.detail
    wx.navigateTo({
      url: ROUTES.POST_DETAIL + '?id=' + post._id
    })
  },

  /**
   * 点赞
   */
  onPostLike: function (e) {
    const { post } = e.detail
    const self = this

    callFunction(CLOUD_FUNCTIONS.POST_ACTION, {
      action: 'like',
      postId: post._id
    }).then(function (result) {
      const updatedPosts = self.data.posts.map(function (p) {
        if (p._id !== post._id) return p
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
   * 收藏
   */
  onPostCollect: function (e) {
    const { post } = e.detail
    const self = this

    callFunction(CLOUD_FUNCTIONS.POST_ACTION, {
      action: 'collect',
      postId: post._id
    }).then(function (result) {
      const updatedPosts = self.data.posts.map(function (p) {
        if (p._id !== post._id) return p
        const delta = result.data.isCollected ? 1 : -1
        return Object.assign({}, p, {
          isCollected: result.data.isCollected,
          collectCount: Math.max(0, (p.collectCount || 0) + delta)
        })
      })
      self.setData({ posts: updatedPosts })
    })
  },

  /**
   * 评论 → 跳转详情页
   */
  onPostComment: function (e) {
    const { post } = e.detail
    wx.navigateTo({
      url: ROUTES.POST_DETAIL + '?id=' + post._id + '&focus=comment'
    })
  }
})
