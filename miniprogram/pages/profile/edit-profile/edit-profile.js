/**
 * 编辑资料页
 * 修改头像、昵称、个人简介
 */
const { CLOUD_FUNCTIONS, LIMITS } = require('../../../config/constants')
const { callFunction } = require('../../../config/api')
const { validateNickname, validateBio } = require('../../../utils/validation')
const { showError, showSuccess } = require('../../../utils/error-handler')

const app = getApp()

Page({
  data: {
    nickname: '',
    avatarUrl: '',
    bio: '',
    nicknameMax: LIMITS.NICKNAME_MAX,
    bioMax: LIMITS.BIO_MAX,
    saving: false,
    avatarUploading: false,
    hasChanges: false,
    originalNickname: '',
    originalAvatarUrl: '',
    originalBio: ''
  },

  onLoad: function () {
    const userInfo = app.globalData.userInfo
    if (!userInfo) {
      showError('请先登录')
      wx.navigateBack()
      return
    }

    const nickname = userInfo.nickName || ''
    const avatarUrl = userInfo.avatarUrl || ''
    const bio = userInfo.bio || ''

    this.setData({
      nickname: nickname,
      avatarUrl: avatarUrl,
      bio: bio,
      originalNickname: nickname,
      originalAvatarUrl: avatarUrl,
      originalBio: bio
    })
  },

  /**
   * 选择并上传头像
   */
  onChooseAvatar: function () {
    const self = this
    if (self.data.avatarUploading) return

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: function (res) {
        const tempFilePath = res.tempFiles[0].tempFilePath
        self._uploadAvatar(tempFilePath)
      },
      fail: function () {
        /* user cancelled, no action needed */
      }
    })
  },

  /**
   * 上传头像到云存储
   */
  _uploadAvatar: function (filePath) {
    const self = this
    self.setData({ avatarUploading: true })

    wx.showLoading({ title: '上传中...' })

    const cloudPath = 'avatars/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg'

    wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: filePath,
      success: function (res) {
        self.setData({
          avatarUrl: res.fileID,
          avatarUploading: false
        })
        self._checkChanges()
        wx.hideLoading()
      },
      fail: function () {
        self.setData({ avatarUploading: false })
        wx.hideLoading()
        showError('头像上传失败，请重试')
      }
    })
  },

  /**
   * 昵称输入
   */
  onNicknameInput: function (e) {
    this.setData({ nickname: e.detail.value })
    this._checkChanges()
  },

  /**
   * 简介输入
   */
  onBioInput: function (e) {
    this.setData({ bio: e.detail.value })
    this._checkChanges()
  },

  /**
   * 检查是否有修改
   */
  _checkChanges: function () {
    const data = this.data
    const changed = data.nickname !== data.originalNickname ||
      data.avatarUrl !== data.originalAvatarUrl ||
      data.bio !== data.originalBio
    this.setData({ hasChanges: changed })
  },

  /**
   * 保存资料
   */
  onSave: function () {
    const self = this
    if (self.data.saving) return

    const nickname = self.data.nickname.trim()
    const bio = self.data.bio.trim()
    const avatarUrl = self.data.avatarUrl

    const nicknameResult = validateNickname(nickname)
    if (!nicknameResult.valid) {
      showError(nicknameResult.message)
      return
    }

    const bioResult = validateBio(bio)
    if (!bioResult.valid) {
      showError(bioResult.message)
      return
    }

    self.setData({ saving: true })
    wx.showLoading({ title: '保存中...' })

    callFunction(CLOUD_FUNCTIONS.USER_AUTH, {
      action: 'updateProfile',
      nickName: nickname,
      avatarUrl: avatarUrl,
      bio: bio
    })
      .then(function (result) {
        const updatedData = Object.assign({}, result.data || result)
        const currentInfo = app.globalData.userInfo || {}
        const newUserInfo = Object.assign({}, currentInfo, {
          nickName: nickname,
          avatarUrl: avatarUrl,
          bio: bio
        }, updatedData)

        app.setUserInfo(newUserInfo)
        wx.hideLoading()
        self.setData({ saving: false })
        showSuccess('保存成功')

        setTimeout(function () {
          wx.navigateBack()
        }, 1000)
      })
      .catch(function () {
        wx.hideLoading()
        self.setData({ saving: false })
      })
  }
})
