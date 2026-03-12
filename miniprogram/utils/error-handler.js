/**
 * 统一错误处理工具
 * 将云函数错误码映射为用户友好的中文提示
 */

const ERROR_MESSAGES = Object.freeze({
  '-1': '网络连接失败，请检查网络设置',
  '-100': '请求超时，请稍后重试',
  '-401': '登录已过期，请重新登录',
  '-403': '没有操作权限',
  '-404': '内容不存在或已被删除',
  '-500': '服务器繁忙，请稍后重试',
  '-501001': '云函数调用失败，请稍后重试',
  '-502001': '数据库操作失败，请稍后重试',
  '-600': '文件上传失败，请重试'
})

const DEFAULT_ERROR_MESSAGE = '操作失败，请稍后重试'

/**
 * 根据错误对象获取用户友好的错误信息
 */
function getErrorMessage(err) {
  if (!err) {
    return DEFAULT_ERROR_MESSAGE
  }

  if (err.errCode && ERROR_MESSAGES[String(err.errCode)]) {
    return ERROR_MESSAGES[String(err.errCode)]
  }

  if (err.errMsg && typeof err.errMsg === 'string') {
    if (err.errMsg.includes('timeout')) {
      return '请求超时，请稍后重试'
    }
    if (err.errMsg.includes('network')) {
      return '网络连接失败，请检查网络设置'
    }
  }

  return DEFAULT_ERROR_MESSAGE
}

/**
 * 显示错误提示
 */
function showError(message) {
  const text = message || DEFAULT_ERROR_MESSAGE
  wx.showToast({
    title: text,
    icon: 'none',
    duration: 2500
  })
}

/**
 * 显示成功提示
 */
function showSuccess(message) {
  wx.showToast({
    title: message,
    icon: 'success',
    duration: 1500
  })
}

/**
 * 处理云函数错误，返回标准化错误对象
 */
function handleCloudError(err) {
  const message = getErrorMessage(err)
  return Object.freeze({
    message: message,
    originalError: err
  })
}

module.exports = {
  getErrorMessage,
  showError,
  showSuccess,
  handleCloudError
}
