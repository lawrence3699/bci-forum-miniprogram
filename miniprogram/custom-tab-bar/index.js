/**
 * 自定义底部导航栏
 * 包含 4 个 tab + 中间凸起的圆形 (+) 发帖按钮
 * 使用文字图标替代图片（避免空图片问题）
 */
const { ROUTES, CLOUD_FUNCTIONS } = require('../config/constants')
const { callFunction } = require('../config/api')

Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: ROUTES.FEED,
        text: '动态',
        icon: '📋',
        iconActive: '📋'
      },
      {
        pagePath: ROUTES.NEWS,
        text: '资讯',
        icon: '📰',
        iconActive: '📰'
      },
      {
        pagePath: ROUTES.NOTIFICATIONS,
        text: '通知',
        icon: '🔔',
        iconActive: '🔔'
      },
      {
        pagePath: ROUTES.PROFILE,
        text: '我的',
        icon: '👤',
        iconActive: '👤'
      }
    ],
    notificationCount: 0
  },

  lifetimes: {
    attached: function () {
      this._fetchUnreadCount()
    }
  },

  pageLifetimes: {
    show: function () {
      this._fetchUnreadCount()
    }
  },

  methods: {
    switchTab: function (e) {
      const dataset = e.currentTarget.dataset
      const path = dataset.path
      const index = parseInt(dataset.index, 10)
      wx.switchTab({ url: path })
      this.setData({ selected: index })
    },

    onCreatePost: function () {
      wx.navigateTo({ url: ROUTES.CREATE })
    },

    _fetchUnreadCount: function () {
      const self = this
      callFunction(CLOUD_FUNCTIONS.NOTIFICATION_SEND, {
        action: 'unreadCount'
      }).then(function (result) {
        if (result && result.data) {
          self.setData({ notificationCount: result.data.unreadCount || 0 })
        }
      }).catch(function () {
        // 静默失败
      })
    }
  }
})
