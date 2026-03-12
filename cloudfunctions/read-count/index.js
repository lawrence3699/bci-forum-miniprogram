const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * Atomically increment readCount for a post.
 */
exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) {
    return { success: false, message: '无法识别用户身份' }
  }

  const { postId } = event

  if (!postId) {
    return { success: false, message: '缺少帖子ID' }
  }

  try {
    await db.collection('posts').doc(postId).update({
      data: { readCount: _.inc(1) }
    })

    return { success: true, data: { postId } }
  } catch (err) {
    console.error('Failed to increment read count for post:', postId, err)
    return { success: false, message: '更新阅读计数失败' }
  }
}
