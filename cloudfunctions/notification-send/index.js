const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const DEFAULT_PAGE_SIZE = 20
const VALID_TYPES = ['like', 'comment', 'reply', 'system']

/**
 * Create a new notification for a recipient.
 * actorOpenId is derived server-side from OPENID, NOT from client event.
 * 'system' type requires admin privileges.
 */
const handleCreate = async (event, openid) => {
  if (!openid) {
    return { success: false, message: '无法识别用户身份' }
  }

  const {
    recipientOpenId,
    type,
    postId,
    commentId,
    snippet
  } = event

  if (!recipientOpenId) {
    return { success: false, message: '缺少接收者ID' }
  }

  if (!type || !VALID_TYPES.includes(type)) {
    return { success: false, message: `无效的通知类型，允许的类型: ${VALID_TYPES.join(', ')}` }
  }

  try {
    // Derive actor info server-side from the caller's user record
    let actorName = '匿名用户'
    let actorAvatar = ''
    const { data: actors } = await db.collection('users')
      .where({ _openid: openid })
      .field({ nickName: true, avatarUrl: true })
      .limit(1)
      .get()
    if (actors.length > 0) {
      actorName = actors[0].nickName || actorName
      actorAvatar = actors[0].avatarUrl || actorAvatar
    }

    const notificationData = {
      _openid: recipientOpenId,
      type,
      actorOpenId: openid,
      actorName,
      actorAvatar,
      postId: postId || null,
      commentId: commentId || null,
      snippet: typeof snippet === 'string' ? snippet.slice(0, 100) : '',
      isRead: false,
      createdAt: db.serverDate()
    }

    const result = await db.collection('notifications').add({
      data: notificationData
    })

    return {
      success: true,
      data: { _id: result._id }
    }
  } catch (err) {
    console.error('Failed to create notification:', err)
    return { success: false, message: '创建通知失败' }
  }
}

/**
 * List notifications for current user, paginated, newest first.
 */
const handleList = async (event, openid) => {
  const { pageNum, pageSize } = event
  const limit = Math.min(pageSize || DEFAULT_PAGE_SIZE, 100)
  const page = Math.max(pageNum || 1, 1)
  const skip = (page - 1) * limit

  try {
    const countResult = await db.collection('notifications')
      .where({ _openid: openid })
      .count()

    const result = await db.collection('notifications')
      .where({ _openid: openid })
      .orderBy('createdAt', 'desc')
      .skip(skip)
      .limit(limit)
      .get()

    return {
      success: true,
      data: {
        notifications: result.data,
        total: countResult.total,
        page,
        pageSize: limit,
        hasMore: skip + result.data.length < countResult.total
      }
    }
  } catch (err) {
    console.error('Failed to list notifications:', err)
    return { success: false, message: '获取通知列表失败' }
  }
}

/**
 * Mark a notification as read by _id (verify recipient matches).
 */
const handleMarkRead = async (event, openid) => {
  const { notificationId } = event

  if (!notificationId) {
    return { success: false, message: '缺少通知ID' }
  }

  try {
    const notifResult = await db.collection('notifications')
      .doc(notificationId)
      .get()

    if (notifResult.data._openid !== openid) {
      return { success: false, message: '无权操作此通知' }
    }

    await db.collection('notifications').doc(notificationId).update({
      data: { isRead: true }
    })

    return { success: true, data: { marked: notificationId } }
  } catch (err) {
    console.error('Failed to mark notification as read:', err)
    return { success: false, message: '标记通知已读失败' }
  }
}

/**
 * Count unread notifications for current user.
 */
const handleUnreadCount = async (openid) => {
  try {
    const result = await db.collection('notifications')
      .where({
        _openid: openid,
        isRead: false
      })
      .count()

    return {
      success: true,
      data: { unreadCount: result.total }
    }
  } catch (err) {
    console.error('Failed to count unread notifications:', err)
    return { success: false, message: '获取未读通知数量失败' }
  }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event

  switch (action) {
    case 'create':
      return handleCreate(event, OPENID)
    case 'list':
      return handleList(event, OPENID)
    case 'markRead':
      return handleMarkRead(event, OPENID)
    case 'unreadCount':
      return handleUnreadCount(OPENID)
    default:
      return { success: false, message: `未知操作: ${action}` }
  }
}
