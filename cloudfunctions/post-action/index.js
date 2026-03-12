const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const VALID_REPORT_REASONS = Object.freeze([
  'spam',
  'harassment',
  'misinformation',
  'inappropriate',
  'other'
])

/**
 * Verify that a post exists by ID.
 * Returns the post document or null.
 */
async function findPost(postId) {
  const { data: posts } = await db.collection('posts')
    .where({ _id: postId })
    .limit(1)
    .get()

  return posts.length > 0 ? posts[0] : null
}

/**
 * Toggle like on a post.
 * If already liked, removes the like and decrements likeCount.
 * If not liked, creates a like and increments likeCount.
 * Uses atomic inc() for the counter.
 */
async function handleLike(event, openid) {
  const { postId } = event

  if (!postId) {
    return { success: false, message: 'postId is required' }
  }

  const post = await findPost(postId)
  if (!post) {
    return { success: false, message: 'Post not found' }
  }

  const { data: existingLikes } = await db.collection('likes')
    .where({ _openid: openid, postId })
    .limit(1)
    .get()

  const alreadyLiked = existingLikes.length > 0

  if (alreadyLiked) {
    await db.collection('likes').doc(existingLikes[0]._id).remove()

    await db.collection('posts')
      .doc(postId)
      .update({ data: { likeCount: _.inc(-1), updatedAt: db.serverDate() } })

    return {
      success: true,
      data: { action: 'unliked', isLiked: false }
    }
  }

  await db.collection('likes').add({
    data: {
      _openid: openid,
      postId,
      createdAt: db.serverDate()
    }
  })

  await db.collection('posts')
    .doc(postId)
    .update({ data: { likeCount: _.inc(1), updatedAt: db.serverDate() } })

  return {
    success: true,
    data: { action: 'liked', isLiked: true }
  }
}

/**
 * Toggle collect (bookmark) on a post.
 * If already collected, removes the collection and decrements collectCount.
 * If not collected, creates a collection record and increments collectCount.
 * Uses atomic inc() for the counter.
 */
async function handleCollect(event, openid) {
  const { postId } = event

  if (!postId) {
    return { success: false, message: 'postId is required' }
  }

  const post = await findPost(postId)
  if (!post) {
    return { success: false, message: 'Post not found' }
  }

  const { data: existingCollections } = await db.collection('collections')
    .where({ _openid: openid, postId })
    .limit(1)
    .get()

  const alreadyCollected = existingCollections.length > 0

  if (alreadyCollected) {
    await db.collection('collections').doc(existingCollections[0]._id).remove()

    await db.collection('posts')
      .doc(postId)
      .update({ data: { collectCount: _.inc(-1), updatedAt: db.serverDate() } })

    return {
      success: true,
      data: { action: 'uncollected', isCollected: false }
    }
  }

  await db.collection('collections').add({
    data: {
      _openid: openid,
      postId,
      createdAt: db.serverDate()
    }
  })

  await db.collection('posts')
    .doc(postId)
    .update({ data: { collectCount: _.inc(1), updatedAt: db.serverDate() } })

  return {
    success: true,
    data: { action: 'collected', isCollected: true }
  }
}

/**
 * Report a post for violating community guidelines.
 * Validates the reason against the allowed list.
 */
async function handleReport(event, openid) {
  const { postId, reason, detail } = event

  if (!postId) {
    return { success: false, message: 'postId is required' }
  }

  if (!reason || !VALID_REPORT_REASONS.includes(reason)) {
    return {
      success: false,
      message: `Reason must be one of: ${VALID_REPORT_REASONS.join(', ')}`
    }
  }

  const post = await findPost(postId)
  if (!post) {
    return { success: false, message: 'Post not found' }
  }

  const { data: existingReports } = await db.collection('reports')
    .where({ _openid: openid, postId })
    .limit(1)
    .get()

  if (existingReports.length > 0) {
    return { success: false, message: 'You have already reported this post' }
  }

  const reportData = {
    _openid: openid,
    postId,
    postAuthorOpenid: post._openid,
    reason,
    detail: typeof detail === 'string' ? detail.slice(0, 500) : '',
    status: 'pending',
    createdAt: db.serverDate()
  }

  const { _id } = await db.collection('reports').add({ data: reportData })

  return {
    success: true,
    data: { ...reportData, _id }
  }
}

const ACTION_HANDLERS = Object.freeze({
  like: handleLike,
  collect: handleCollect,
  report: handleReport
})

exports.main = async (event) => {
  try {
    const { OPENID } = cloud.getWXContext()
    if (!OPENID) {
      return { success: false, message: 'Unable to identify user: OPENID is missing' }
    }

    const { action } = event

    const handler = ACTION_HANDLERS[action]
    if (!handler) {
      return { success: false, message: `Unknown action: ${action}` }
    }

    return await handler(event, OPENID)
  } catch (error) {
    console.error('[post-action] Error:', error)
    return { success: false, message: error.message || 'Internal server error' }
  }
}
