/**
 * 云函数调用封装层
 * 所有云函数调用通过此模块，统一错误处理
 * 返回新对象，不修改输入参数
 */
const { CLOUD_FUNCTIONS } = require('./constants')
const { handleCloudError, showError } = require('../utils/error-handler')

/**
 * 调用云函数的通用方法
 * @param {string} name - 云函数名称
 * @param {Object} data - 请求参数
 * @returns {Promise<Object>} - 返回云函数结果
 */
function callFunction(name, data) {
  return new Promise(function (resolve, reject) {
    wx.cloud.callFunction({
      name: name,
      data: Object.assign({}, data),
      success: function (res) {
        if (res.result && res.result.success === false) {
          const error = handleCloudError(res.result)
          showError(error.message)
          reject(error)
        } else {
          resolve(res.result)
        }
      },
      fail: function (err) {
        const error = handleCloudError(err)
        showError(error.message)
        reject(error)
      }
    })
  })
}

// 用户认证
function userAuth(data) {
  return callFunction(CLOUD_FUNCTIONS.USER_AUTH, data)
}

// 创建帖子
function postCreate(data) {
  return callFunction(CLOUD_FUNCTIONS.POST_CREATE, data)
}

// 查询帖子
function postQuery(data) {
  return callFunction(CLOUD_FUNCTIONS.POST_QUERY, data)
}

// 帖子操作（点赞/收藏/举报）
function postAction(data) {
  return callFunction(CLOUD_FUNCTIONS.POST_ACTION, data)
}

// 评论管理
function commentManage(data) {
  return callFunction(CLOUD_FUNCTIONS.COMMENT_MANAGE, data)
}

// 内容审核
function contentModerate(data) {
  return callFunction(CLOUD_FUNCTIONS.CONTENT_MODERATE, data)
}

// 发送通知
function notificationSend(data) {
  return callFunction(CLOUD_FUNCTIONS.NOTIFICATION_SEND, data)
}

// 新闻管理
function newsFetch(data) {
  return callFunction(CLOUD_FUNCTIONS.NEWS_FETCH, data)
}

// 管理员操作
function adminOps(data) {
  return callFunction(CLOUD_FUNCTIONS.ADMIN_OPS, data)
}

// 阅读计数
function readCount(data) {
  return callFunction(CLOUD_FUNCTIONS.READ_COUNT, data)
}

module.exports = {
  callFunction: callFunction,
  userAuth: userAuth,
  postCreate: postCreate,
  postQuery: postQuery,
  postAction: postAction,
  commentManage: commentManage,
  contentModerate: contentModerate,
  notificationSend: notificationSend,
  newsFetch: newsFetch,
  adminOps: adminOps,
  readCount: readCount
}
