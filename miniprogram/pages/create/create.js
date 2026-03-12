/**
 * 发帖页
 * 选择分类 + 编辑内容 + 上传图片 + 提交
 */
const { CATEGORIES, CLOUD_FUNCTIONS, LIMITS, ROUTES } = require('../../config/constants')
const { callFunction } = require('../../config/api')
const { validatePostContent, validateCategory, validateImageCount } = require('../../utils/validation')
const { requireAuth } = require('../../behaviors/auth-guard')
const { showError, showSuccess } = require('../../utils/error-handler')

const categoryList = Object.keys(CATEGORIES)
  .map(function (key) {
    return Object.freeze({
      key: key,
      name: CATEGORIES[key].name,
      color: CATEGORIES[key].color
    })
  })
  .sort(function (a, b) {
    return CATEGORIES[a.key].sortOrder - CATEGORIES[b.key].sortOrder
  })

Page({
  data: {
    categoryList: categoryList,
    selectedCategory: '',
    content: '',
    images: [],
    submitting: false,
    contentMax: LIMITS.POST_CONTENT_MAX,
    contentLength: 0
  },

  onLoad: function () {
    const app = getApp()
    const authResult = requireAuth(app.globalData)
    if (!authResult.allowed) {
      showError('请先登录')
      wx.redirectTo({ url: authResult.redirectTo })
    }
  },

  /**
   * 选择分类
   */
  onCategorySelect: function (e) {
    const key = e.currentTarget.dataset.key
    if (!key) return
    const newCategory = key === this.data.selectedCategory ? '' : key
    this.setData({ selectedCategory: newCategory })
  },

  /**
   * 内容输入
   */
  onContentInput: function (e) {
    const value = e.detail.value || ''
    this.setData({
      content: value,
      contentLength: value.length
    })
  },

  /**
   * 添加图片
   */
  onImageAdd: function () {
    const self = this
    const remaining = LIMITS.IMAGE_MAX_COUNT - self.data.images.length
    if (remaining <= 0) {
      showError('最多上传' + LIMITS.IMAGE_MAX_COUNT + '张图片')
      return
    }

    wx.chooseMedia({
      count: remaining,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: function (res) {
        const newPaths = res.tempFiles.map(function (file) {
          return file.tempFilePath
        })
        const updatedImages = self.data.images.concat(newPaths)
        self.setData({ images: updatedImages })
      },
      fail: function (err) {
        if (err.errMsg && err.errMsg.indexOf('cancel') === -1) {
          showError('选择图片失败')
        }
      }
    })
  },

  /**
   * 删除图片
   */
  onImageRemove: function (e) {
    const removeIndex = e.detail.index
    const updatedImages = this.data.images.filter(function (_, idx) {
      return idx !== removeIndex
    })
    this.setData({ images: updatedImages })
  },

  /**
   * 提交帖子
   */
  onSubmit: function () {
    const self = this
    if (self.data.submitting) return

    // 校验分类
    const categoryResult = validateCategory(self.data.selectedCategory)
    if (!categoryResult.valid) {
      showError(categoryResult.message)
      return
    }

    // 校验内容
    const contentResult = validatePostContent(self.data.content)
    if (!contentResult.valid) {
      showError(contentResult.message)
      return
    }

    // 校验图片数量
    const imageResult = validateImageCount(self.data.images)
    if (!imageResult.valid) {
      showError(imageResult.message)
      return
    }

    self.setData({ submitting: true })

    const app = getApp()
    const userInfo = app.globalData.userInfo || {}

    self._uploadImages(self.data.images)
      .then(function (cloudPaths) {
        return callFunction(CLOUD_FUNCTIONS.POST_CREATE, {
          content: self.data.content.trim(),
          category: self.data.selectedCategory,
          images: cloudPaths,
          authorName: userInfo.nickName || '匿名用户',
          authorAvatar: userInfo.avatarUrl || ''
        })
      })
      .then(function () {
        showSuccess('发布成功')
        setTimeout(function () {
          wx.navigateBack()
        }, 1000)
      })
      .catch(function () {
        self.setData({ submitting: false })
      })
  },

  /**
   * 批量上传图片到云存储
   * @param {string[]} tempPaths - 临时文件路径数组
   * @returns {Promise<string[]>} - 云存储文件 ID 数组
   */
  _uploadImages: function (tempPaths) {
    if (!tempPaths || tempPaths.length === 0) {
      return Promise.resolve([])
    }

    const uploadTasks = tempPaths.map(function (path) {
      const ext = path.split('.').pop() || 'png'
      const cloudPath = 'posts/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext
      return new Promise(function (resolve, reject) {
        wx.cloud.uploadFile({
          cloudPath: cloudPath,
          filePath: path,
          success: function (res) {
            resolve(res.fileID)
          },
          fail: function (err) {
            reject(err)
          }
        })
      })
    })

    return Promise.all(uploadTasks)
  }
})
