const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const MAX_BATCH_SIZE = 100

/**
 * Verify that the caller is an admin user.
 * Returns false if not admin or if the check itself fails.
 */
const verifyAdmin = async (openid) => {
  try {
    const result = await db.collection('users')
      .where({ _openid: openid, isAdmin: true })
      .limit(1)
      .get()

    return result.data.length > 0
  } catch (err) {
    console.error('Admin verification failed:', err)
    return false
  }
}

/**
 * Delete all documents in a collection matching a where clause.
 * Works around the 100-record batch limit by looping.
 */
const deleteAllMatching = async (collectionName, whereClause) => {
  let totalDeleted = 0
  let hasMore = true

  while (hasMore) {
    const batch = await db.collection(collectionName)
      .where(whereClause)
      .limit(MAX_BATCH_SIZE)
      .get()

    if (batch.data.length === 0) {
      hasMore = false
      break
    }

    const deletePromises = batch.data.map((doc) =>
      db.collection(collectionName).doc(doc._id).remove()
    )

    await Promise.all(deletePromises)
    totalDeleted += batch.data.length

    if (batch.data.length < MAX_BATCH_SIZE) {
      hasMore = false
    }
  }

  return totalDeleted
}

/**
 * Delete a post and all related data (comments, likes, collections).
 */
const handleDeletePost = async (event) => {
  const { postId } = event

  if (!postId) {
    return { success: false, message: '缺少帖子ID' }
  }

  try {
    await db.collection('posts').doc(postId).remove()

    const deletedComments = await deleteAllMatching('comments', { postId })
    const deletedLikes = await deleteAllMatching('likes', { postId })
    const deletedCollections = await deleteAllMatching('collections', { postId })

    return {
      success: true,
      data: {
        deleted: postId,
        relatedDeleted: {
          comments: deletedComments,
          likes: deletedLikes,
          collections: deletedCollections
        }
      }
    }
  } catch (err) {
    console.error('Failed to delete post:', err)
    return { success: false, message: '删除帖子失败' }
  }
}

/**
 * Hide a post by setting isHidden=true.
 */
const handleHidePost = async (event) => {
  const { postId } = event

  if (!postId) {
    return { success: false, message: '缺少帖子ID' }
  }

  try {
    await db.collection('posts').doc(postId).update({
      data: { isHidden: true }
    })

    return { success: true, data: { hidden: postId } }
  } catch (err) {
    console.error('Failed to hide post:', err)
    return { success: false, message: '隐藏帖子失败' }
  }
}

/**
 * Ban a user by setting isBanned=true.
 */
const handleBanUser = async (event) => {
  const { targetOpenId } = event

  if (!targetOpenId) {
    return { success: false, message: '缺少目标用户ID' }
  }

  try {
    const userResult = await db.collection('users')
      .where({ _openid: targetOpenId })
      .limit(1)
      .get()

    if (userResult.data.length === 0) {
      return { success: false, message: '目标用户不存在' }
    }

    await db.collection('users').doc(userResult.data[0]._id).update({
      data: { isBanned: true }
    })

    return { success: true, data: { banned: targetOpenId } }
  } catch (err) {
    console.error('Failed to ban user:', err)
    return { success: false, message: '封禁用户失败' }
  }
}

/**
 * Review a report: mark as 'reviewed' or 'dismissed'.
 */
const handleReviewReport = async (event) => {
  const { reportId, status } = event

  if (!reportId) {
    return { success: false, message: '缺少举报ID' }
  }

  const validStatuses = ['reviewed', 'dismissed']
  if (!status || !validStatuses.includes(status)) {
    return { success: false, message: `无效状态，允许的状态: ${validStatuses.join(', ')}` }
  }

  try {
    await db.collection('reports').doc(reportId).update({
      data: { status }
    })

    return { success: true, data: { reportId, status } }
  } catch (err) {
    console.error('Failed to review report:', err)
    return { success: false, message: '审核举报失败' }
  }
}

/**
 * Set a user as admin (super admin operation).
 */
const handleSetAdmin = async (event) => {
  const { targetOpenId } = event

  if (!targetOpenId) {
    return { success: false, message: '缺少目标用户ID' }
  }

  try {
    const userResult = await db.collection('users')
      .where({ _openid: targetOpenId })
      .limit(1)
      .get()

    if (userResult.data.length === 0) {
      return { success: false, message: '目标用户不存在' }
    }

    await db.collection('users').doc(userResult.data[0]._id).update({
      data: { isAdmin: true }
    })

    return { success: true, data: { newAdmin: targetOpenId } }
  } catch (err) {
    console.error('Failed to set admin:', err)
    return { success: false, message: '设置管理员失败' }
  }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event

  const isAdmin = await verifyAdmin(OPENID)
  if (!isAdmin) {
    return { success: false, message: '需要管理员权限' }
  }

  switch (action) {
    case 'deletePost':
      return handleDeletePost(event)
    case 'hidePost':
      return handleHidePost(event)
    case 'banUser':
      return handleBanUser(event)
    case 'reviewReport':
      return handleReviewReport(event)
    case 'setAdmin':
      return handleSetAdmin(event)
    default:
      return { success: false, message: `未知操作: ${action}` }
  }
}
