/**
 * 我的帖子页
 * 展示当前用户发布的所有帖子，支持分页和下拉刷新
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

  /**
   * 加载用户帖子
   * @param {boolean} isRefresh 是否重新加载
   */
  _loadPosts: function (isRefresh) {
    const self = this
    const userInfo = app.globalData.userInfo

    if (!userInfo || !userInfo._openid) {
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
      action: 'userPosts',
      targetOpenid: userInfo._openid,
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
   * 收藏
   */
  onPostCollect: function (e) {
    const post = e.detail.post
    const self = this

    callFunction(CLOUD_FUNCTIONS.POST_ACTION, {
      action: 'collect',
      postId: post._id
    }).then(function (result) {
      const data = result.data || result
      const updatedPosts = self.data.posts.map(function (p) {
        if (p._id !== post._id) return p
        const delta = data.isCollected ? 1 : -1
        return Object.assign({}, p, {
          isCollected: data.isCollected,
          collectCount: Math.max(0, (p.collectCount || 0) + delta)
        })
      })
      self.setData({ posts: updatedPosts })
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
