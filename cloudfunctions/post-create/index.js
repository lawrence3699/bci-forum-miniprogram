const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const VALID_CATEGORIES = Object.freeze([
  'bci-research',
  'epilepsy',
  'parkinsons',
  'stroke',
  'neural-prosthetics',
  'brain-health',
  'caregiver'
])

const POST_CONTENT_MAX = 2000
const IMAGE_MAX_COUNT = 9
const RATE_LIMIT_POSTS_PER_HOUR = 10

/**
 * Validate the post creation input.
 * Returns null if valid, or an error message string if invalid.
 */
function validateInput(event) {
  const { content, category, images } = event

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return 'Content is required and must be a non-empty string'
  }

  if (content.length > POST_CONTENT_MAX) {
    return `Content must be ${POST_CONTENT_MAX} characters or less`
  }

  if (!category || !VALID_CATEGORIES.includes(category)) {
    return `Category must be one of: ${VALID_CATEGORIES.join(', ')}`
  }

  if (images !== undefined) {
    if (!Array.isArray(images)) {
      return 'Images must be an array'
    }
    if (images.length > IMAGE_MAX_COUNT) {
      return `A maximum of ${IMAGE_MAX_COUNT} images are allowed`
    }
    const allStrings = images.every(
      (img) => typeof img === 'string' && img.length > 0
    )
    if (!allStrings) {
      return 'Each image must be a non-empty string URL'
    }
  }

  return null
}

/**
 * Check if the user has exceeded the post rate limit (10 posts per hour).
 */
async function checkRateLimit(openid) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)

  const { total } = await db.collection('posts')
    .where({
      _openid: openid,
      createdAt: _.gte(oneHourAgo)
    })
    .count()

  return total >= RATE_LIMIT_POSTS_PER_HOUR
}

/**
 * Run WeChat content moderation on text.
 * Returns true if content passes, false if flagged.
 * On API failure, returns null (indeterminate).
 */
async function moderateContent(content, openid) {
  try {
    const result = await cloud.openapi.security.msgSecCheck({
      openid,
      scene: 2,
      version: 2,
      content
    })
    const isSafe = result.result && result.result.suggest === 'pass'
    return isSafe
  } catch (error) {
    console.warn('[post-create] Content moderation API failed:', error.message)
    return null
  }
}

exports.main = async (event) => {
  try {
    const { OPENID } = cloud.getWXContext()
    if (!OPENID) {
      return { success: false, message: 'Unable to identify user: OPENID is missing' }
    }

    const validationError = validateInput(event)
    if (validationError) {
      return { success: false, message: validationError }
    }

    const rateLimited = await checkRateLimit(OPENID)
    if (rateLimited) {
      return {
        success: false,
        message: 'Rate limit exceeded: you can create at most 10 posts per hour'
      }
    }

    const { content, category, images, authorName, authorAvatar } = event
    const trimmedContent = content.trim()

    const moderationResult = await moderateContent(trimmedContent, OPENID)

    if (moderationResult === false) {
      return { success: false, message: 'Content did not pass moderation review' }
    }

    const isModerated = moderationResult === true
    const safeImages = Array.isArray(images) ? [...images] : []
    const now = db.serverDate()

    const postData = {
      _openid: OPENID,
      authorName: typeof authorName === 'string' ? authorName : '',
      authorAvatar: typeof authorAvatar === 'string' ? authorAvatar : '',
      content: trimmedContent,
      category,
      images: safeImages,
      likeCount: 0,
      commentCount: 0,
      collectCount: 0,
      readCount: 0,
      isModerated,
      isHidden: false,
      isPinned: false,
      createdAt: now,
      updatedAt: now
    }

    const { _id } = await db.collection('posts').add({ data: postData })

    return { success: true, data: { ...postData, _id } }
  } catch (error) {
    console.error('[post-create] Error:', error)
    return { success: false, message: error.message || 'Internal server error' }
  }
}
