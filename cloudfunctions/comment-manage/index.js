const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command
const MAX_CONTENT_LENGTH = 500
const DEFAULT_PAGE_SIZE = 20
const RATE_LIMIT_COMMENTS_PER_HOUR = 60

/**
 * Validate that a string is non-empty and within max length.
 */
const validateContent = (content, maxLength) => {
  if (!content || typeof content !== 'string') {
    return { valid: false, message: '评论内容不能为空' }
  }
  const trimmed = content.trim()
  if (trimmed.length === 0) {
    return { valid: false, message: '评论内容不能为空' }
  }
  if (trimmed.length > maxLength) {
    return { valid: false, message: `评论内容不能超过${maxLength}个字符` }
  }
  return { valid: true, trimmed }
}

/**
 * Call content moderation cloud function.
 * Fail-open: if moderation errors, allow the comment through.
 */
const moderateContent = async (content) => {
  try {
    const result = await cloud.callFunction({
      name: 'content-moderate',
      data: { content }
    })
    return result.result
  } catch (err) {
    console.warn('Content moderation call failed, allowing content:', err)
    return { pass: true, uncertain: true }
  }
}

/**
 * Check comment rate limit per user.
 */
const checkCommentRateLimit = async (openid) => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
  const { total } = await db.collection('comments')
    .where({ _openid: openid, createdAt: _.gte(oneHourAgo) })
    .count()
  return total >= RATE_LIMIT_COMMENTS_PER_HOUR
}

/**
 * Add a new comment to a post.
 */
const handleAdd = async (event, openid) => {
  const { postId, content, parentCommentId } = event

  if (!postId) {
    return { success: false, message: '缺少帖子ID' }
  }

  const rateLimited = await checkCommentRateLimit(openid)
  if (rateLimited) {
    return { success: false, message: '评论过于频繁，请稍后再试' }
  }

  const validation = validateContent(content, MAX_CONTENT_LENGTH)
  if (!validation.valid) {
    return { success: false, message: validation.message }
  }

  const moderationResult = await moderateContent(validation.trimmed)
  if (moderationResult && !moderationResult.pass) {
    return { success: false, message: '评论包含违规内容，请修改后重试' }
  }

  try {
    // Derive author info server-side
    let serverAuthorName = '匿名用户'
    let serverAuthorAvatar = ''
    const { data: users } = await db.collection('users')
      .where({ _openid: openid })
      .field({ nickName: true, avatarUrl: true })
      .limit(1)
      .get()
    if (users.length > 0) {
      serverAuthorName = users[0].nickName || serverAuthorName
      serverAuthorAvatar = users[0].avatarUrl || serverAuthorAvatar
    }

    const commentData = {
      _openid: openid,
      postId,
      content: validation.trimmed,
      authorName: serverAuthorName,
      authorAvatar: serverAuthorAvatar,
      parentCommentId: parentCommentId || null,
      isModerated: true,
      isHidden: false,
      createdAt: db.serverDate()
    }

    const addResult = await db.collection('comments').add({
      data: commentData
    })

    try {
      await db.collection('posts').doc(postId).update({
        data: { commentCount: _.inc(1) }
      })
    } catch (err) {
      console.error('Failed to increment commentCount for post:', postId, err)
    }

    return {
      success: true,
      data: { _id: addResult._id }
    }
  } catch (err) {
    console.error('Failed to add comment:', err)
    return { success: false, message: '添加评论失败，请稍后重试' }
  }
}

/**
 * List comments for a post, paginated by cursor.
 */
const handleList = async (event) => {
  const { postId, cursor, pageSize } = event

  if (!postId) {
    return { success: false, message: '缺少帖子ID' }
  }

  const limit = Math.min(pageSize || DEFAULT_PAGE_SIZE, 100)

  try {
    let query = db.collection('comments')
      .where({
        postId,
        isHidden: false
      })
      .orderBy('createdAt', 'asc')

    if (cursor) {
      query = query.skip(Number(cursor))
    }

    const result = await query.limit(limit).get()

    const nextCursor = cursor
      ? Number(cursor) + result.data.length
      : result.data.length

    const hasMore = result.data.length === limit

    return {
      success: true,
      data: {
        comments: result.data,
        nextCursor: hasMore ? nextCursor : null,
        hasMore
      }
    }
  } catch (err) {
    console.error('Failed to list comments:', err)
    return { success: false, message: '获取评论列表失败' }
  }
}

/**
 * Delete own comment (verify ownership).
 */
const handleDelete = async (event, openid) => {
  const { commentId } = event

  if (!commentId) {
    return { success: false, message: '缺少评论ID' }
  }

  try {
    const commentResult = await db.collection('comments').doc(commentId).get()
    const comment = commentResult.data

    if (comment._openid !== openid) {
      return { success: false, message: '只能删除自己的评论' }
    }

    await db.collection('comments').doc(commentId).remove()

    try {
      await db.collection('posts').doc(comment.postId).update({
        data: { commentCount: _.inc(-1) }
      })
    } catch (err) {
      console.error('Failed to decrement commentCount for post:', comment.postId, err)
    }

    return { success: true, data: { deleted: commentId } }
  } catch (err) {
    console.error('Failed to delete comment:', err)
    return { success: false, message: '删除评论失败' }
  }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event

  if (action !== 'list' && !OPENID) {
    return { success: false, message: '无法识别用户身份' }
  }

  switch (action) {
    case 'add':
      return handleAdd(event, OPENID)
    case 'list':
      return handleList(event)
    case 'delete':
      return handleDelete(event, OPENID)
    default:
      return { success: false, message: `未知操作: ${action}` }
  }
}
