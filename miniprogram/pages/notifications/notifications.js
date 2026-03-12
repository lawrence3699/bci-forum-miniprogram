/**
 * 通知页 — 通知列表（Tab 页）
 * 下拉刷新 + 分页加载 + 标记已读
 */
const { CLOUD_FUNCTIONS, ROUTES, LIMITS, NOTIFICATION_TYPES } = require('../../config/constants')
const { callFunction } = require('../../config/api')
const { formatRelativeTime } = require('../../utils/date')

const ACTION_TEXT_MAP = Object.freeze({
  [NOTIFICATION_TYPES.LIKE]: '点赞了你的帖子',
  [NOTIFICATION_TYPES.COMMENT]: '评论了你的帖子',
  [NOTIFICATION_TYPES.REPLY]: '回复了你的评论',
  [NOTIFICATION_TYPES.SYSTEM]: '系统通知'
})

Page({
  data: {
    notifications: [],
    loading: true,
    loadingMore: false,
    hasMore: true,
    pageNum: 1,
    isEmpty: false
  },

  onLoad: function () {
    this._loadNotifications(true)
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
  },

  onPullDownRefresh: function () {
    this._loadNotifications(true)
  },

  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loadingMore) {
      this._loadNotifications(false)
    }
  },

  /**
   * 加载通知列表
   * @param {boolean} isRefresh 是否重新加载
   */
  _loadNotifications: function (isRefresh) {
    const self = this
    const nextPage = isRefresh ? 1 : self.data.pageNum + 1

    if (isRefresh) {
      self.setData({ loading: true, pageNum: 1 })
    } else {
      self.setData({ loadingMore: true })
    }

    callFunction(CLOUD_FUNCTIONS.NOTIFICATION_SEND, {
      action: 'list',
      pageNum: nextPage,
      pageSize: LIMITS.PAGE_SIZE
    })
      .then(function (result) {
        const rawList = (result.data && result.data.notifications) || []
        const formatted = rawList.map(function (item) {
          return Object.assign({}, item, {
            actionText: _getActionText(item.type),
            timeText: formatRelativeTime(item.createTime)
          })
        })

        const allNotifications = isRefresh
          ? formatted
          : self.data.notifications.concat(formatted)

        self.setData({
          notifications: allNotifications,
          pageNum: nextPage,
          hasMore: rawList.length >= LIMITS.PAGE_SIZE,
          loading: false,
          loadingMore: false,
          isEmpty: allNotifications.length === 0
        })

        if (isRefresh) {
          wx.stopPullDownRefresh()
        }
      })
      .catch(function () {
        self.setData({ loading: false, loadingMore: false })
        if (isRefresh) {
          wx.stopPullDownRefresh()
        }
      })
  },

  /**
   * 点击通知 → 标记已读 + 跳转关联帖子
   */
  onNotificationTap: function (e) {
    const self = this
    const index = e.currentTarget.dataset.index
    const notification = self.data.notifications[index]

    if (!notification) {
      return
    }

    // 标记已读（乐观更新）
    if (!notification.isRead) {
      const updated = self.data.notifications.map(function (item, i) {
        if (i !== index) {
          return item
        }
        return Object.assign({}, item, { isRead: true })
      })
      self.setData({ notifications: updated })

      callFunction(CLOUD_FUNCTIONS.NOTIFICATION_SEND, {
        action: 'markRead',
        notificationId: notification._id
      }).catch(function () {
        // 回滚已读状态
        const reverted = self.data.notifications.map(function (item, i) {
          if (i !== index) {
            return item
          }
          return Object.assign({}, item, { isRead: false })
        })
        self.setData({ notifications: reverted })
      })
    }

    // 跳转到关联帖子
    if (notification.postId) {
      wx.navigateTo({
        url: ROUTES.POST_DETAIL + '?id=' + notification.postId
      })
    }
  }
})

/**
 * 获取通知类型的显示文本
 */
function _getActionText(type) {
  return ACTION_TEXT_MAP[type] || '系统通知'
}
