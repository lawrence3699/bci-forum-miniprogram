/**
 * 日期格式化工具函数
 * 所有函数为纯函数，无副作用
 */

/**
 * 将输入转换为 Date 对象
 */
function toDate(input) {
  if (input == null) {
    return null
  }
  if (input instanceof Date) {
    return input
  }
  if (typeof input === 'number' || typeof input === 'string') {
    const d = new Date(input)
    return isNaN(d.getTime()) ? null : d
  }
  return null
}

/**
 * 补零
 */
function pad(n) {
  return n < 10 ? '0' + n : String(n)
}

/**
 * 相对时间格式化
 * 刚刚 / X分钟前 / X小时前 / 昨天 / X天前 / YYYY-MM-DD
 */
function formatRelativeTime(input) {
  const date = toDate(input)
  if (!date) {
    return ''
  }

  const now = Date.now()
  const diff = now - date.getTime()
  if (diff < 0) {
    return '刚刚'
  }
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) {
    return '刚刚'
  }
  if (minutes < 60) {
    return minutes + '分钟前'
  }
  if (hours < 24) {
    return hours + '小时前'
  }
  if (days === 1) {
    return '昨天'
  }
  if (days <= 7) {
    return days + '天前'
  }

  return formatDate(date)
}

/**
 * 绝对时间格式化：YYYY-MM-DD HH:mm
 */
function formatAbsoluteTime(input) {
  const date = toDate(input)
  if (!date) {
    return ''
  }
  const y = date.getFullYear()
  const m = pad(date.getMonth() + 1)
  const d = pad(date.getDate())
  const h = pad(date.getHours())
  const min = pad(date.getMinutes())
  return y + '-' + m + '-' + d + ' ' + h + ':' + min
}

/**
 * 日期格式化：YYYY-MM-DD
 */
function formatDate(input) {
  const date = toDate(input)
  if (!date) {
    return ''
  }
  const y = date.getFullYear()
  const m = pad(date.getMonth() + 1)
  const d = pad(date.getDate())
  return y + '-' + m + '-' + d
}

module.exports = {
  formatRelativeTime,
  formatAbsoluteTime,
  formatDate
}
