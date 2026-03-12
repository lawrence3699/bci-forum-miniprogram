/**
 * 我的收藏页
 * 展示当前用户收藏的帖子，支持分页和下拉刷新
 */
const { CLOUD_FUNCTIONS, LIMITS, ROUTES } = require('../../../config/constants')
const { callFunction } = require('../../../config/api')
const { showError } = require('../../../utils/error-handler')

const app = getApp()

Page({
  data: {
    posts: [],
    loading: true,
    loadingMore: false,
    hasMore: true,
    nextCursor: null,
    isEmpty: false
  },

  onLoad: function () {
    this._loadCollections(true)
  },

  onShow: function () {
    if (!this.data.loading && this.data.posts.length > 0) {
      this._loadCollections(true)
    }
  },

  onPullDownRefresh: function () {
    this._loadCollections(true)
  },

  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loadingMore) {
      this._loadCollections(false)
    }
  },

  /**
   * 加载收藏列表
   * @param {boolean} isRefresh 是否重新加载
   */
  _loadCollections: function (isRefresh) {
    const self = this
    const userInfo = app.globalData.userInfo

    if (!userInfo) {
      self.setData({
        loading: false,
        isEmpty: true
      })
      wx.stopPullDownRefresh()
      showError('请先登录')
      return
    }

    if (isRefresh) {
      self.setData({ loading: true, nextCursor: null })
    } else {
      self.setData({ loadingMore: true })
    }

    const params = {
      action: 'userCollections',
      pageSize: LIMITS.PAGE_SIZE
    }

    if (!isRefresh && self.data.nextCursor) {
      params.cursor = self.data.nextCursor
    }

    callFunction(CLOUD_FUNCTIONS.POST_QUERY, params)
      .then(function (result) {
        const data = result.data || result
        const newPosts = data.posts || []
        const allPosts = isRefresh
          ? newPosts
          : self.data.posts.concat(newPosts)

        self.setData({
          posts: allPosts,
          nextCursor: data.nextCursor || null,
          hasMore: data.hasMore !== false,
          loading: false,
          loadingMore: false,
          isEmpty: allPosts.length === 0
        })

        if (isRefresh) {
          wx.stopPullDownRefresh()
        }
      })
      .catch(function () {
        self.setData({
          loading: false,
          loadingMore: false
        })
        if (isRefresh) {
          wx.stopPullDownRefresh()
        }
      })
  },

  /**
   * 点击帖子卡片
   */
  onPostTap: function (e) {
    const post = e.detail.post
    if (post && post._id) {
      wx.navigateTo({
        url: ROUTES.POST_DETAIL + '?id=' + post._id
      })
    }
  },

  /**
   * 点赞
   */
  onPostLike: function (e) {
    const post = e.detail.post
    const self = this

    callFunction(CLOUD_FUNCTIONS.POST_ACTION, {
      action: 'like',
      postId: post._id
    }).then(function (result) {
      const data = result.data || result
      const updatedPosts = self.data.posts.map(function (p) {
        if (p._id !== post._id) return p
        const delta = data.isLiked ? 1 : -1
        return Object.assign({}, p, {
          isLiked: data.isLiked,
          likeCount: Math.max(0, (p.likeCount || 0) + delta)
        })
      })
      self.setData({ posts: updatedPosts })
    })
  },

  /**
   * 收藏/取消收藏
   */
  onPostCollect: function (e) {
    const post = e.detail.post
    const self = this

    callFunction(CLOUD_FUNCTIONS.POST_ACTION, {
      action: 'collect',
      postId: post._id
    }).then(function (result) {
      const data = result.data || result
      if (!data.isCollected) {
        const filteredPosts = self.data.posts.filter(function (p) {
          return p._id !== post._id
        })
        self.setData({
          posts: filteredPosts,
          isEmpty: filteredPosts.length === 0
        })
      } else {
        const updatedPosts = self.data.posts.map(function (p) {
          if (p._id !== post._id) return p
          return Object.assign({}, p, {
            isCollected: true,
            collectCount: (p.collectCount || 0) + 1
          })
        })
        self.setData({ posts: updatedPosts })
      }
    })
  },

  /**
   * 评论
   */
  onPostComment: function (e) {
    const post = e.detail.post
    if (post && post._id) {
      wx.navigateTo({
        url: ROUTES.POST_DETAIL + '?id=' + post._id + '&focus=comment'
      })
    }
  }
})
