/**
 * user-badge 用户徽章组件
 * 显示用户头像 + 昵称，管理员角色显示徽章
 */
const { ROLES } = require('../../config/constants')

Component({
  properties: {
    user: {
      type: Object,
      value: {}
    }
  },

  data: {
    isAdmin: false
  },

  observers: {
    'user': function observeUser(user) {
      if (!user) return
      this.setData({
        isAdmin: user.role === ROLES.ADMIN
      })
    }
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { user: this.properties.user })
    }
  }
})
