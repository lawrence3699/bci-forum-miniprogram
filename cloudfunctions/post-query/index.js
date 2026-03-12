const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const $ = db.command.aggregate

const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 20

/**
 * Clamp page size to valid range.
 */
function clampPageSize(pageSize) {
  const size = parseInt(pageSize, 10)
  if (isNaN(size) || size < 1) {
    return DEFAULT_PAGE_SIZE
  }
  return Math.min(size, MAX_PAGE_SIZE)
}

/**
 * Look up whether the current user has liked/collected the given post IDs.
 * Returns a map of postId -> { isLiked, isCollected }.
 */
async function getUserInteractions(openid, postIds) {
  if (!openid || postIds.length === 0) {
    return {}
  }

  const [likesResult, collectionsResult] = await Promise.all([
    db.collection('likes')
      .where({ _openid: openid, postId: _.in(postIds) })
      .field({ postId: true })
      .get(),
    db.collection('collections')
      .where({ _openid: openid, postId: _.in(postIds) })
      .field({ postId: true })
      .get()
  ])

  const likedSet = new Set(likesResult.data.map((item) => item.postId))
  const collectedSet = new Set(collectionsResult.data.map((item) => item.postId))

  const interactions = {}
  for (const id of postIds) {
    interactions[id] = {
      isLiked: likedSet.has(id),
      isCollected: collectedSet.has(id)
    }
  }
  return interactions
}

/**
 * Attach isLiked / isCollected flags to each post.
 * Returns a new array (does not mutate input).
 */
function attachInteractions(posts, interactions) {
  return posts.map((post) => {
    const flags = interactions[post._id] || { isLiked: false, isCollected: false }
    return { ...post, isLiked: flags.isLiked, isCollected: flags.isCollected }
  })
}

/**
 * List posts with optional category filter and cursor-based pagination.
 */
async function handleList(event, openid) {
  const { category, cursor } = event
  const pageSize = clampPageSize(event.pageSize)

  const filter = { isHidden: _.neq(true) }
  if (category) {
    filter.category = category
  }
  if (cursor) {
    filter._id = _.lt(cursor)
  }

  const { data: posts } = await db.collection('posts')
    .where(filter)
    .orderBy('createdAt', 'desc')
    .limit(pageSize)
    .get()

  const postIds = posts.map((p) => p._id)
  const interactions = await getUserInteractions(openid, postIds)
  const enrichedPosts = attachInteractions(posts, interactions)
  const nextCursor = posts.length > 0 ? posts[posts.length - 1]._id : null

  return {
    success: true,
    data: {
      posts: enrichedPosts,
      nextCursor,
      hasMore: posts.length === pageSize
    }
  }
}

/**
 * Get a single post's full detail.
 */
async function handleDetail(event, openid) {
  const { postId } = event

  if (!postId) {
    return { success: false, message: 'postId is required' }
  }

  const { data: posts } = await db.collection('posts')
    .where({ _id: postId, isHidden: _.neq(true) })
    .limit(1)
    .get()

  if (posts.length === 0) {
    return { success: false, message: 'Post not found' }
  }

  const post = posts[0]
  const interactions = await getUserInteractions(openid, [post._id])
  const enrichedPosts = attachInteractions([post], interactions)

  return { success: true, data: enrichedPosts[0] }
}

/**
 * Get posts by a specific user, paginated.
 */
async function handleUserPosts(event, openid) {
  const { targetOpenid, cursor } = event
  const pageSize = clampPageSize(event.pageSize)

  if (!targetOpenid) {
    return { success: false, message: 'targetOpenid is required' }
  }

  const filter = { _openid: targetOpenid, isHidden: _.neq(true) }
  if (cursor) {
    filter._id = _.lt(cursor)
  }

  const { data: posts } = await db.collection('posts')
    .where(filter)
    .orderBy('createdAt', 'desc')
    .limit(pageSize)
    .get()

  const postIds = posts.map((p) => p._id)
  const interactions = await getUserInteractions(openid, postIds)
  const enrichedPosts = attachInteractions(posts, interactions)
  const nextCursor = posts.length > 0 ? posts[posts.length - 1]._id : null

  return {
    success: true,
    data: {
      posts: enrichedPosts,
      nextCursor,
      hasMore: posts.length === pageSize
    }
  }
}

/**
 * Get posts that the current user has collected, paginated.
 */
async function handleUserCollections(event, openid) {
  if (!openid) {
    return { success: false, message: 'Unable to identify user' }
  }

  const { cursor } = event
  const pageSize = clampPageSize(event.pageSize)

  const collectionFilter = { _openid: openid }
  if (cursor) {
    collectionFilter._id = _.lt(cursor)
  }

  const { data: collectionRecords } = await db.collection('collections')
    .where(collectionFilter)
    .orderBy('createdAt', 'desc')
    .limit(pageSize)
    .get()

  if (collectionRecords.length === 0) {
    return {
      success: true,
      data: { posts: [], nextCursor: null, hasMore: false }
    }
  }

  const postIds = collectionRecords.map((c) => c.postId)
  const nextCursor = collectionRecords[collectionRecords.length - 1]._id

  const { data: posts } = await db.collection('posts')
    .where({ _id: _.in(postIds) })
    .get()

  const postMap = {}
  for (const post of posts) {
    postMap[post._id] = post
  }

  const orderedPosts = postIds
    .map((id) => postMap[id])
    .filter((post) => post !== undefined)

  const interactions = await getUserInteractions(openid, orderedPosts.map((p) => p._id))
  const enrichedPosts = attachInteractions(orderedPosts, interactions)

  return {
    success: true,
    data: {
      posts: enrichedPosts,
      nextCursor,
      hasMore: collectionRecords.length === pageSize
    }
  }
}

const ACTION_HANDLERS = Object.freeze({
  list: handleList,
  detail: handleDetail,
  userPosts: handleUserPosts,
  userCollections: handleUserCollections
})

exports.main = async (event) => {
  try {
    const { OPENID } = cloud.getWXContext()
    const { action } = event

    const handler = ACTION_HANDLERS[action]
    if (!handler) {
      return { success: false, message: `Unknown action: ${action}` }
    }

    return await handler(event, OPENID)
  } catch (error) {
    console.error('[post-query] Error:', error)
    return { success: false, message: error.message || 'Internal server error' }
  }
}
