/**
 * 管理后台 — 举报管理 + 文章管理
 * 需要管理员权限
 */
const { CLOUD_FUNCTIONS, CATEGORIES } = require('../../config/constants')
const { callFunction } = require('../../config/api')
const { requireAdmin } = require('../../behaviors/auth-guard')
const { showError, showSuccess } = require('../../utils/error-handler')
const articleHelper = require('../../utils/admin-article')

const TABS = Object.freeze([
  { key: 'reports', label: '举报管理' },
  { key: 'articles', label: '文章管理' }
])

const categoryOptions = Object.keys(CATEGORIES).map(function (key) {
  return { key: key, name: CATEGORIES[key].name }
})

Page({
  data: {
    tabs: TABS,
    activeTab: 'reports',
    /* 举报管理 */
    reports: [],
    reportsLoading: true,
    reportsEmpty: false,
    /* 文章管理 */
    articles: [],
    articlesLoading: true,
    articlesEmpty: false,
    articlesPageNum: 1,
    articlesHasMore: true,
    /* 创建文章表单 */
    showCreateForm: false,
    categoryOptions: categoryOptions,
    form: {
      title: '',
      summary: '',
      content: '',
      coverImage: '',
      source: '',
      categoryIndex: 0
    }
  },

  onLoad: function () {
    const app = getApp()
    const guard = requireAdmin(app.globalData)

    if (!guard.allowed) {
      showError(guard.reason || '需要管理员权限')
      wx.navigateBack()
      return
    }

    this._loadReports()
  },

  /**
   * 切换 Tab
   */
  onTabTap: function (e) {
    const key = e.currentTarget.dataset.key
    if (!key || key === this.data.activeTab) {
      return
    }

    this.setData({ activeTab: key })

    if (key === 'reports' && this.data.reports.length === 0) {
      this._loadReports()
    }
    if (key === 'articles' && this.data.articles.length === 0) {
      articleHelper.loadArticles(this, true)
    }
  },

  /* ========== 举报管理 ========== */

  /**
   * 加载举报列表
   */
  _loadReports: function () {
    const self = this
    self.setData({ reportsLoading: true })

    callFunction(CLOUD_FUNCTIONS.ADMIN_OPS, {
      action: 'listReports',
      status: 'pending'
    })
      .then(function (result) {
        const reports = (result.data && result.data.reports) || []
        self.setData({
          reports: reports,
          reportsLoading: false,
          reportsEmpty: reports.length === 0
        })
      })
      .catch(function () {
        self.setData({ reportsLoading: false })
      })
  },

  /**
   * 审核举报 — 确认违规
   */
  onReviewReport: function (e) {
    const self = this
    const index = e.currentTarget.dataset.index
    const report = self.data.reports[index]
    if (!report) {
      return
    }

    wx.showModal({
      title: '确认审核',
      content: '确认该举报内容违规？将标记为已审核。',
      confirmText: '确认违规',
      confirmColor: '#E53E3E',
      success: function (res) {
        if (!res.confirm) {
          return
        }
        _reviewReport(self, index, report._id, 'reviewed', '已审核')
      }
    })
  },

  /**
   * 驳回举报
   */
  onDismissReport: function (e) {
    const self = this
    const index = e.currentTarget.dataset.index
    const report = self.data.reports[index]
    if (!report) {
      return
    }

    _reviewReport(self, index, report._id, 'dismissed', '已驳回')
  },

  /**
   * 隐藏帖子
   */
  onHidePost: function (e) {
    const postId = e.currentTarget.dataset.postid
    if (!postId) {
      return
    }

    wx.showModal({
      title: '隐藏帖子',
      content: '确定隐藏该帖子？隐藏后普通用户将无法看到。',
      confirmText: '确定隐藏',
      confirmColor: '#D69E2E',
      success: function (res) {
        if (!res.confirm) {
          return
        }
        _adminPostAction('hidePost', postId, '帖子已隐藏')
      }
    })
  },

  /**
   * 删除帖子
   */
  onDeletePost: function (e) {
    const postId = e.currentTarget.dataset.postid
    if (!postId) {
      return
    }

    wx.showModal({
      title: '删除帖子',
      content: '确定永久删除该帖子？此操作不可撤销。',
      confirmText: '永久删除',
      confirmColor: '#E53E3E',
      success: function (res) {
        if (!res.confirm) {
          return
        }
        _adminPostAction('deletePost', postId, '帖子已删除')
      }
    })
  },

  /* ========== 文章管理（委托 articleHelper）========== */

  onLoadMoreArticles: function () {
    if (this.data.articlesHasMore && !this.data.articlesLoading) {
      articleHelper.loadArticles(this, false)
    }
  },

  onShowCreateForm: function () {
    this.setData({
      showCreateForm: true,
      form: {
        title: '',
        summary: '',
        content: '',
        coverImage: '',
        source: '',
        categoryIndex: 0
      }
    })
  },

  onHideCreateForm: function () {
    this.setData({ showCreateForm: false })
  },

  onFormInput: function (e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    if (!field) {
      return
    }
    const updatedForm = Object.assign({}, this.data.form)
    updatedForm[field] = value
    this.setData({ form: updatedForm })
  },

  onCategoryChange: function (e) {
    const updatedForm = Object.assign({}, this.data.form, {
      categoryIndex: parseInt(e.detail.value, 10)
    })
    this.setData({ form: updatedForm })
  },

  onChooseCover: function () {
    articleHelper.chooseCoverImage(this)
  },

  onSubmitArticle: function () {
    articleHelper.submitArticle(this, categoryOptions)
  },

  onDeleteArticle: function (e) {
    const index = e.currentTarget.dataset.index
    articleHelper.deleteArticle(this, index)
  }
})

/* ========== 私有辅助函数 ========== */

/**
 * 执行举报审核操作
 */
function _reviewReport(page, index, reportId, resultType, successMsg) {
  callFunction(CLOUD_FUNCTIONS.ADMIN_OPS, {
    action: 'reviewReport',
    reportId: reportId,
    result: resultType
  })
    .then(function () {
      showSuccess(successMsg)
      const updated = page.data.reports.filter(function (_, i) {
        return i !== index
      })
      page.setData({
        reports: updated,
        reportsEmpty: updated.length === 0
      })
    })
    .catch(function () {
      showError('操作失败，请重试')
    })
}

/**
 * 执行管理员帖子操作（隐藏/删除）
 */
function _adminPostAction(action, postId, successMsg) {
  callFunction(CLOUD_FUNCTIONS.ADMIN_OPS, {
    action: action,
    postId: postId
  })
    .then(function () {
      showSuccess(successMsg)
    })
    .catch(function () {
      showError('操作失败，请重试')
    })
}
