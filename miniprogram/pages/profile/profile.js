/**
 * 个人中心页 — Tab 页
 * 登录/注册、用户信息展示、菜单导航、退出登录
 */
const { CLOUD_FUNCTIONS, ROUTES, ROLES } = require('../../config/constants')
const { callFunction } = require('../../config/api')
const { showError, showSuccess } = require('../../utils/error-handler')

const app = getApp()

Page({
  data: {
    userInfo: null,
    isLoggedIn: false,
    isAdmin: false,
    loginLoading: false,
    profileLoading: false,
    menuItems: [
      { key: 'my-posts', label: '我的帖子', icon: '\uD83D\uDCDD', route: ROUTES.MY_POSTS },
      { key: 'my-collections', label: '我的收藏', icon: '\u2B50', route: ROUTES.MY_COLLECTIONS },
      { key: 'my-comments', label: '我的评论', icon: '\uD83D\uDCAC', route: ROUTES.MY_COMMENTS },
      { key: 'edit-profile', label: '编辑资料', icon: '\u270F\uFE0F', route: ROUTES.EDIT_PROFILE }
    ]
  },

  onLoad: function () {
    this._refreshProfile()
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 })
    }
    this._refreshProfile()
  },

  /**
   * 刷新用户资料
   * 优先读 globalData，若存在则同步拉取最新资料
   */
  _refreshProfile: function () {
    const userInfo = app.globalData.userInfo
    if (userInfo) {
      this.setData({
        userInfo: Object.assign({}, userInfo),
        isLoggedIn: true,
        isAdmin: userInfo.role === ROLES.ADMIN
      })
      this._fetchLatestProfile()
    } else {
      this.setData({
        userInfo: null,
        isLoggedIn: false,
        isAdmin: false
      })
    }
  },

  /**
   * 从服务端获取最新用户资料
   */
  _fetchLatestProfile: function () {
    const self = this
    self.setData({ profileLoading: true })

    callFunction(CLOUD_FUNCTIONS.USER_AUTH, { action: 'getProfile' })
      .then(function (result) {
        const profile = result.data || result
        if (profile && profile.nickName) {
          const newUserInfo = Object.assign({}, profile)
          app.setUserInfo(newUserInfo)
          self.setData({
            userInfo: newUserInfo,
            isLoggedIn: true,
            isAdmin: newUserInfo.role === ROLES.ADMIN,
            profileLoading: false
          })
        } else {
          self.setData({ profileLoading: false })
        }
      })
      .catch(function () {
        self.setData({ profileLoading: false })
      })
  },

  /**
   * 登录流程：获取用户头像昵称 → 云函数登录 → 更新资料
   */
  onLogin: function () {
    const self = this
    if (self.data.loginLoading) return

    self.setData({ loginLoading: true })

    wx.getUserProfile({
      desc: '用于完善个人资料',
      success: function (profileRes) {
        const wxUserInfo = profileRes.userInfo
        self._doLogin(wxUserInfo)
      },
      fail: function () {
        self.setData({ loginLoading: false })
        showError('需要授权才能登录')
      }
    })
  },

  /**
   * 执行云函数登录 + 更新资料
   */
  _doLogin: function (wxUserInfo) {
    const self = this

    callFunction(CLOUD_FUNCTIONS.USER_AUTH, { action: 'login' })
      .then(function (loginResult) {
        const baseInfo = loginResult.data || loginResult
        return callFunction(CLOUD_FUNCTIONS.USER_AUTH, {
          action: 'updateProfile',
          nickName: wxUserInfo.nickName,
          avatarUrl: wxUserInfo.avatarUrl,
          bio: ''
        }).then(function (updateResult) {
          const updatedInfo = Object.assign({}, baseInfo, updateResult.data || updateResult, {
            nickName: wxUserInfo.nickName,
            avatarUrl: wxUserInfo.avatarUrl
          })
          app.setUserInfo(updatedInfo)
          self.setData({
            userInfo: Object.assign({}, updatedInfo),
            isLoggedIn: true,
            isAdmin: updatedInfo.role === ROLES.ADMIN,
            loginLoading: false
          })
          showSuccess('登录成功')
        })
      })
      .catch(function () {
        self.setData({ loginLoading: false })
      })
  },

  /**
   * 菜单项点击
   */
  onMenuTap: function (e) {
    const route = e.currentTarget.dataset.route
    if (!route) return
    wx.navigateTo({ url: route })
  },

  /**
   * 跳转管理后台
   */
  onAdminTap: function () {
    wx.navigateTo({ url: ROUTES.ADMIN })
  },

  /**
   * 退出登录
   */
  onLogout: function () {
    const self = this

    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      confirmText: '退出',
      confirmColor: '#E53E3E',
      success: function (res) {
        if (res.confirm) {
          app.setUserInfo(null)
          self.setData({
            userInfo: null,
            isLoggedIn: false,
            isAdmin: false
          })
          showSuccess('已退出登录')
        }
      }
    })
  }
})
