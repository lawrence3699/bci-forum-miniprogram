/**
 * 帖子详情页
 * 完整帖子内容 + 互动操作 + 评论列表 + 评论输入
 */
const { CLOUD_FUNCTIONS, LIMITS, REPORT_REASONS } = require('../../config/constants')
const { callFunction } = require('../../config/api')
const { validateComment } = require('../../utils/validation')
const { requireAuth, isLoggedIn } = require('../../behaviors/auth-guard')
const { showError, showSuccess } = require('../../utils/error-handler')
const { formatRelativeTime } = require('../../utils/date')

Page({
  data: {
    postId: '',
    post: null,
    loading: true,
    comments: [],
    commentLoading: true,
    commentCursor: null,
    commentHasMore: true,
    loadingMoreComments: false,
    showCommentInput: false,
    commentPlaceholder: '写下你的评论...',
    parentCommentId: '',
    isLiked: false,
    isCollected: false,
    likeCount: 0,
    collectCount: 0,
    commentCount: 0,
    readCount: 0,
    focusComment: false
  },

  onLoad: function (options) {
    if (!options || !options.id) {
      showError('帖子不存在')
      wx.navigateBack()
      return
    }
    this.setData({ postId: options.id })

    if (options.focus === 'comment') {
      this.setData({ focusComment: true })
    }

    this._loadPostDetail()
    this._loadComments(true)
    this._incrementReadCount()
  },

  onPullDownRefresh: function () {
    const self = this
    Promise.all([
      self._loadPostDetail(),
      self._loadComments(true)
    ]).then(function () {
      wx.stopPullDownRefresh()
    }).catch(function () {
      wx.stopPullDownRefresh()
    })
  },

  onReachBottom: function () {
    if (this.data.commentHasMore && !this.data.loadingMoreComments) {
      this._loadComments(false)
    }
  },

  onShareAppMessage: function () {
    const post = this.data.post
    const title = post ? post.content.slice(0, 50) : 'BCI 脑健康论坛'
    return {
      title: title,
      path: '/pages/post-detail/post-detail?id=' + this.data.postId
    }
  },

  /**
   * 加载帖子详情
   */
  _loadPostDetail: function () {
    const self = this
    self.setData({ loading: true })

    return callFunction(CLOUD_FUNCTIONS.POST_QUERY, {
      action: 'detail',
      postId: self.data.postId
    }).then(function (result) {
      const post = result.data || result
      const formattedPost = Object.assign({}, post, {
        timeText: formatRelativeTime(post.createdAt),
        author: Object.assign({}, {
          nickName: post.authorName || '匿名用户',
          avatarUrl: post.authorAvatar || ''
        })
      })

      self.setData({
        post: formattedPost,
        isLiked: post.isLiked || false,
        isCollected: post.isCollected || false,
        likeCount: post.likeCount || 0,
        collectCount: post.collectCount || 0,
        commentCount: post.commentCount || 0,
        readCount: post.readCount || 0,
        loading: false
      })

      if (self.data.focusComment) {
        self.setData({
          showCommentInput: true,
          focusComment: false
        })
      }
    }).catch(function () {
      self.setData({ loading: false })
    })
  },

  /**
   * 加载评论列表
   * @param {boolean} isRefresh - 是否重新加载
   */
  _loadComments: function (isRefresh) {
    const self = this

    if (isRefresh) {
      self.setData({ commentLoading: true, commentCursor: null })
    } else {
      self.setData({ loadingMoreComments: true })
    }

    const params = {
      action: 'list',
      postId: self.data.postId,
      pageSize: LIMITS.PAGE_SIZE
    }

    if (!isRefresh && self.data.commentCursor) {
      params.cursor = self.data.commentCursor
    }

    return callFunction(CLOUD_FUNCTIONS.COMMENT_MANAGE, params)
      .then(function (result) {
        const newComments = (result.data && result.data.comments) || []
        const formatted = newComments.map(function (c) {
          return Object.assign({}, c, {
            relativeTime: formatRelativeTime(c.createdAt)
          })
        })
        const allComments = isRefresh
          ? formatted
          : self.data.comments.concat(formatted)

        self.setData({
          comments: allComments,
          commentCursor: result.data ? result.data.nextCursor : null,
          commentHasMore: result.data ? result.data.hasMore : false,
          commentLoading: false,
          loadingMoreComments: false
        })
      })
      .catch(function () {
        self.setData({ commentLoading: false, loadingMoreComments: false })
      })
  },

  /**
   * 增加阅读计数
   */
  _incrementReadCount: function () {
    callFunction(CLOUD_FUNCTIONS.READ_COUNT, {
      postId: this.data.postId
    }).catch(function () {
      // 阅读计数失败不影响用户体验
    })
  },

  /**
   * 点赞
   */
  onLikeTap: function () {
    const self = this
    const app = getApp()
    if (!isLoggedIn(app.globalData)) {
      showError('请先登录')
      return
    }

    callFunction(CLOUD_FUNCTIONS.POST_ACTION, {
      action: 'like',
      postId: self.data.postId
    }).then(function (result) {
      const liked = result.data ? result.data.isLiked : !self.data.isLiked
      const delta = liked ? 1 : -1
      self.setData({
        isLiked: liked,
        likeCount: Math.max(0, self.data.likeCount + delta)
      })
    })
  },

  /**
   * 收藏
   */
  onCollectTap: function () {
    const self = this
    const app = getApp()
    if (!isLoggedIn(app.globalData)) {
      showError('请先登录')
      return
    }

    callFunction(CLOUD_FUNCTIONS.POST_ACTION, {
      action: 'collect',
      postId: self.data.postId
    }).then(function (result) {
      const collected = result.data ? result.data.isCollected : !self.data.isCollected
      const delta = collected ? 1 : -1
      self.setData({
        isCollected: collected,
        collectCount: Math.max(0, self.data.collectCount + delta)
      })
      showSuccess(collected ? '已收藏' : '已取消收藏')
    })
  },

  /**
   * 举报
   */
  onReportTap: function () {
    const self = this
    const app = getApp()
    if (!isLoggedIn(app.globalData)) {
      showError('请先登录')
      return
    }

    const reasons = REPORT_REASONS.map(function (r) { return r.label })

    wx.showActionSheet({
      itemList: reasons,
      success: function (res) {
        const selected = REPORT_REASONS[res.tapIndex]
        if (!selected) return

        callFunction(CLOUD_FUNCTIONS.POST_ACTION, {
          action: 'report',
          postId: self.data.postId,
          reason: selected.key
        }).then(function () {
          showSuccess('举报已提交')
        })
      }
    })
  },

  /**
   * 图片预览
   */
  onImageTap: function (e) {
    const { url } = e.currentTarget.dataset
    const images = this.data.post ? (this.data.post.images || []) : []
    wx.previewImage({
      current: url,
      urls: images
    })
  },

  /**
   * 打开评论输入框
   */
  onCommentBarTap: function () {
    const app = getApp()
    if (!isLoggedIn(app.globalData)) {
      showError('请先登录')
      return
    }

    this.setData({
      showCommentInput: true,
      parentCommentId: '',
      commentPlaceholder: '写下你的评论...'
    })
  },

  /**
   * 回复评论
   */
  onCommentReply: function (e) {
    const comment = e.detail.comment
    const app = getApp()
    if (!isLoggedIn(app.globalData)) {
      showError('请先登录')
      return
    }

    this.setData({
      showCommentInput: true,
      parentCommentId: comment._id,
      commentPlaceholder: '回复 @' + (comment.authorName || '匿名用户') + '...'
    })
  },

  /**
   * 提交评论
   */
  onCommentSubmit: function (e) {
    const self = this
    const content = e.detail.content

    const validation = validateComment(content)
    if (!validation.valid) {
      showError(validation.message)
      return
    }

    const app = getApp()
    const userInfo = app.globalData.userInfo || {}

    const params = {
      action: 'add',
      postId: self.data.postId,
      content: content.trim(),
      authorName: userInfo.nickName || '匿名用户',
      authorAvatar: userInfo.avatarUrl || ''
    }

    if (self.data.parentCommentId) {
      params.parentCommentId = self.data.parentCommentId
    }

    callFunction(CLOUD_FUNCTIONS.COMMENT_MANAGE, params)
      .then(function () {
        showSuccess('评论成功')
        self.setData({
          showCommentInput: false,
          parentCommentId: '',
          commentCount: self.data.commentCount + 1
        })
        self._loadComments(true)
      })
  },

  /**
   * 关闭评论输入框
   */
  onCommentClose: function () {
    this.setData({
      showCommentInput: false,
      parentCommentId: ''
    })
  },

  /**
   * 删除自己的评论
   */
  onCommentDelete: function (e) {
    const self = this
    const commentId = e.currentTarget.dataset.commentId
    if (!commentId) return

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条评论吗？',
      confirmText: '删除',
      confirmColor: '#E53E3E',
      success: function (res) {
        if (!res.confirm) return

        callFunction(CLOUD_FUNCTIONS.COMMENT_MANAGE, {
          action: 'delete',
          commentId: commentId
        }).then(function () {
          showSuccess('已删除')
          const updatedComments = self.data.comments.filter(function (c) {
            return c._id !== commentId
          })
          self.setData({
            comments: updatedComments,
            commentCount: Math.max(0, self.data.commentCount - 1)
          })
        })
      }
    })
  }
})
