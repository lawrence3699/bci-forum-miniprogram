/**
 * 帖子操作纯逻辑函数
 * 点赞/收藏切换、列表更新、帖子删除
 * 所有函数返回新对象，不修改输入
 */

/**
 * 切换点赞状态，返回新帖子对象
 */
function toggleLike(post) {
  const isLiked = !post.isLiked
  const delta = isLiked ? 1 : -1
  const newCount = Math.max(0, post.likeCount + delta)
  return Object.assign({}, post, {
    isLiked: isLiked,
    likeCount: newCount
  })
}

/**
 * 切换收藏状态，返回新帖子对象
 */
function toggleCollect(post) {
  const isCollected = !post.isCollected
  const delta = isCollected ? 1 : -1
  const newCount = Math.max(0, post.collectCount + delta)
  return Object.assign({}, post, {
    isCollected: isCollected,
    collectCount: newCount
  })
}

/**
 * 用更新后的帖子替换列表中对应项，返回新列表
 */
function updatePostInList(list, updatedPost) {
  return list.map(function (item) {
    if (item._id === updatedPost._id) {
      return Object.assign({}, updatedPost)
    }
    return Object.assign({}, item)
  })
}

/**
 * 从列表中移除指定帖子，返回新列表
 */
function removePostFromList(list, postId) {
  return list.filter(function (item) {
    return item._id !== postId
  })
}

module.exports = {
  toggleLike: toggleLike,
  toggleCollect: toggleCollect,
  updatePostInList: updatePostInList,
  removePostFromList: removePostFromList
}
