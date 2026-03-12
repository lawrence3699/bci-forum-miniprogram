const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

/**
 * Content moderation cloud function.
 * Calls WeChat msgSecCheck API to detect prohibited content.
 *
 * Fail-open strategy: if the API call fails, content is allowed through
 * but flagged with uncertain:true for manual review.
 */
exports.main = async (event) => {
  const { content } = event

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return { pass: true }
  }

  try {
    const result = await cloud.openapi.security.msgSecCheck({
      content: content.trim()
    })

    if (result && result.errCode === 87014) {
      return { pass: false, reason: '内容包含违规信息' }
    }

    return { pass: true }
  } catch (err) {
    if (err.errCode === 87014) {
      return { pass: false, reason: '内容包含违规信息' }
    }

    console.warn('Content moderation API error, failing open:', err)
    return { pass: true, uncertain: true }
  }
}
