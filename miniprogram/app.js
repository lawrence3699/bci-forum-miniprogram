/**
 * 小程序入口文件
 * 职责：云开发初始化、全局状态管理、免责声明
 * 无全局可变变量，状态存放在 globalData 中（只读引用）
 */
const { DISCLAIMER_TEXT, CLOUD_FUNCTIONS } = require('./config/constants')
const { callFunction } = require('./config/api')

App({
  onLaunch: function () {
    // 初始化云开发（环境 ID 通过项目配置注入，不硬编码）
    if (wx.cloud) {
      wx.cloud.init({
        traceUser: true
      })
    }

    // 首次打开弹出免责声明
    this.checkDisclaimer()

    // 自动登录（静默获取用户记录）
    this.autoLogin()
  },

  /**
   * 静默登录：获取或创建用户记录
   */
  autoLogin: function () {
    const self = this
    callFunction(CLOUD_FUNCTIONS.USER_AUTH, { action: 'login' })
      .then(function (result) {
        if (result && result.data) {
          self.setUserInfo(result.data)
        }
      })
      .catch(function () {
        // 静默失败，用户可稍后手动登录
      })
  },

  /**
   * 检查并展示免责声明
   */
  checkDisclaimer: function () {
    let accepted = false
    try {
      accepted = wx.getStorageSync('disclaimer_accepted')
    } catch (e) {
      accepted = false
    }
    if (!accepted) {
      wx.showModal({
        title: '免责声明',
        content: DISCLAIMER_TEXT,
        showCancel: false,
        confirmText: '我已了解',
        success: function (res) {
          if (res.confirm) {
            wx.setStorageSync('disclaimer_accepted', true)
          }
        }
      })
    }
  },

  /**
   * 全局数据（只读引用，页面通过 getApp().globalData 访问）
   * 修改 userInfo 应通过 setUserInfo 方法
   */
  globalData: {
    userInfo: null
  },

  /**
   * 设置用户信息（不可变模式：创建新对象替换）
   */
  setUserInfo: function (info) {
    this.globalData = Object.assign({}, this.globalData, {
      userInfo: info ? Object.assign({}, info) : null
    })
  }
})
