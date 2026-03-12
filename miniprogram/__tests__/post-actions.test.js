/**
 * post-actions behavior 单元测试
 * 测试帖子操作的纯逻辑函数（点赞/收藏切换、列表更新）
 */
const postActions = require('../behaviors/post-actions')

describe('behaviors/post-actions', () => {
  const samplePost = Object.freeze({
    _id: 'post1',
    content: '测试帖子',
    likeCount: 5,
    collectCount: 3,
    isLiked: false,
    isCollected: false
  })

  describe('toggleLike', () => {
    it('未点赞 → 点赞：likeCount +1, isLiked=true', () => {
      const result = postActions.toggleLike(samplePost)
      expect(result.isLiked).toBe(true)
      expect(result.likeCount).toBe(6)
    })

    it('已点赞 → 取消：likeCount -1, isLiked=false', () => {
      const liked = Object.freeze({ ...samplePost, isLiked: true, likeCount: 6 })
      const result = postActions.toggleLike(liked)
      expect(result.isLiked).toBe(false)
      expect(result.likeCount).toBe(5)
    })

    it('不应修改原始对象', () => {
      postActions.toggleLike(samplePost)
      expect(samplePost.isLiked).toBe(false)
      expect(samplePost.likeCount).toBe(5)
    })

    it('likeCount 不应小于 0', () => {
      const zeroLike = Object.freeze({ ...samplePost, isLiked: true, likeCount: 0 })
      const result = postActions.toggleLike(zeroLike)
      expect(result.likeCount).toBe(0)
    })
  })

  describe('toggleCollect', () => {
    it('未收藏 → 收藏：collectCount +1, isCollected=true', () => {
      const result = postActions.toggleCollect(samplePost)
      expect(result.isCollected).toBe(true)
      expect(result.collectCount).toBe(4)
    })

    it('已收藏 → 取消：collectCount -1, isCollected=false', () => {
      const collected = Object.freeze({ ...samplePost, isCollected: true, collectCount: 4 })
      const result = postActions.toggleCollect(collected)
      expect(result.isCollected).toBe(false)
      expect(result.collectCount).toBe(3)
    })

    it('不应修改原始对象', () => {
      postActions.toggleCollect(samplePost)
      expect(samplePost.isCollected).toBe(false)
      expect(samplePost.collectCount).toBe(3)
    })

    it('collectCount 不应小于 0', () => {
      const zero = Object.freeze({ ...samplePost, isCollected: true, collectCount: 0 })
      const result = postActions.toggleCollect(zero)
      expect(result.collectCount).toBe(0)
    })
  })

  describe('updatePostInList', () => {
    it('应用新帖子替换列表中对应 _id 的项', () => {
      const list = [
        { _id: 'a', likeCount: 1 },
        { _id: 'b', likeCount: 2 },
        { _id: 'c', likeCount: 3 }
      ]
      const updated = { _id: 'b', likeCount: 99 }
      const newList = postActions.updatePostInList(list, updated)

      expect(newList).toHaveLength(3)
      expect(newList[1].likeCount).toBe(99)
    })

    it('不应修改原始列表', () => {
      const list = [{ _id: 'a', likeCount: 1 }]
      const updated = { _id: 'a', likeCount: 99 }
      const newList = postActions.updatePostInList(list, updated)

      expect(list[0].likeCount).toBe(1)
      expect(newList[0].likeCount).toBe(99)
      expect(newList).not.toBe(list)
    })

    it('找不到 _id 时应返回原列表副本', () => {
      const list = [{ _id: 'a' }]
      const newList = postActions.updatePostInList(list, { _id: 'z' })
      expect(newList).toEqual(list)
      expect(newList).not.toBe(list)
    })
  })

  describe('removePostFromList', () => {
    it('应移除指定 _id 的帖子', () => {
      const list = [{ _id: 'a' }, { _id: 'b' }, { _id: 'c' }]
      const newList = postActions.removePostFromList(list, 'b')
      expect(newList).toHaveLength(2)
      expect(newList.find(p => p._id === 'b')).toBeUndefined()
    })

    it('不应修改原始列表', () => {
      const list = [{ _id: 'a' }, { _id: 'b' }]
      postActions.removePostFromList(list, 'a')
      expect(list).toHaveLength(2)
    })
  })
})
