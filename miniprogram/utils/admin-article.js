/**
 * 管理后台 — 文章管理辅助函数
 * 封面上传、文章创建、文章删除逻辑
 */
const { CLOUD_FUNCTIONS, LIMITS } = require('../config/constants')
const { callFunction } = require('../config/api')
const { showError, showSuccess } = require('./error-handler')

/**
 * 加载文章列表
 * @param {Object} page - Page 实例
 * @param {boolean} isRefresh - 是否重新加载
 */
function loadArticles(page, isRefresh) {
  const nextPage = isRefresh ? 1 : page.data.articlesPageNum + 1

  page.setData({ articlesLoading: true })

  callFunction(CLOUD_FUNCTIONS.NEWS_FETCH, {
    action: 'list',
    pageNum: nextPage,
    pageSize: LIMITS.PAGE_SIZE
  })
    .then(function (result) {
      const newArticles = (result.data && result.data.articles) || []
      const allArticles = isRefresh
        ? newArticles
        : page.data.articles.concat(newArticles)

      page.setData({
        articles: allArticles,
        articlesPageNum: nextPage,
        articlesHasMore: newArticles.length >= LIMITS.PAGE_SIZE,
        articlesLoading: false,
        articlesEmpty: allArticles.length === 0
      })
    })
    .catch(function () {
      page.setData({ articlesLoading: false })
    })
}

/**
 * 上传封面图并更新表单
 * @param {Object} page - Page 实例
 */
function chooseCoverImage(page) {
  wx.chooseMedia({
    count: 1,
    mediaType: ['image'],
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: function (res) {
      const tempPath = res.tempFiles[0].tempFilePath
      const cloudPath = 'news-covers/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg'

      wx.showLoading({ title: '上传中...' })

      wx.cloud.uploadFile({
        cloudPath: cloudPath,
        filePath: tempPath,
        success: function (uploadRes) {
          const updatedForm = Object.assign({}, page.data.form, {
            coverImage: uploadRes.fileID
          })
          page.setData({ form: updatedForm })
        },
        fail: function () {
          showError('图片上传失败，请重试')
        },
        complete: function () {
          wx.hideLoading()
        }
      })
    }
  })
}

/**
 * 提交创建文章
 * @param {Object} page - Page 实例
 * @param {Array} categoryOptions - 分类选项列表
 */
function submitArticle(page, categoryOptions) {
  const form = page.data.form

  if (!form.title.trim()) {
    showError('请输入文章标题')
    return
  }
  if (!form.content.trim()) {
    showError('请输入文章内容')
    return
  }

  const selectedCategory = categoryOptions[form.categoryIndex]

  wx.showLoading({ title: '发布中...' })

  callFunction(CLOUD_FUNCTIONS.NEWS_FETCH, {
    action: 'create',
    title: form.title.trim(),
    summary: form.summary.trim(),
    content: form.content.trim(),
    coverImage: form.coverImage,
    source: form.source.trim(),
    category: selectedCategory ? selectedCategory.key : ''
  })
    .then(function () {
      wx.hideLoading()
      showSuccess('文章发布成功')
      page.setData({ showCreateForm: false })
      loadArticles(page, true)
    })
    .catch(function () {
      wx.hideLoading()
      showError('发布失败，请重试')
    })
}

/**
 * 删除文章（带确认对话框）
 * @param {Object} page - Page 实例
 * @param {number} index - 文章在列表中的索引
 */
function deleteArticle(page, index) {
  const article = page.data.articles[index]
  if (!article) {
    return
  }

  wx.showModal({
    title: '删除文章',
    content: '确定删除「' + article.title + '」？此操作不可撤销。',
    confirmText: '删除',
    confirmColor: '#E53E3E',
    success: function (res) {
      if (!res.confirm) {
        return
      }
      callFunction(CLOUD_FUNCTIONS.NEWS_FETCH, {
        action: 'delete',
        articleId: article._id
      })
        .then(function () {
          showSuccess('文章已删除')
          const updated = page.data.articles.filter(function (_, i) {
            return i !== index
          })
          page.setData({
            articles: updated,
            articlesEmpty: updated.length === 0
          })
        })
        .catch(function () {
          showError('删除失败，请重试')
        })
    }
  })
}

module.exports = {
  loadArticles: loadArticles,
  chooseCoverImage: chooseCoverImage,
  submitArticle: submitArticle,
  deleteArticle: deleteArticle
}
