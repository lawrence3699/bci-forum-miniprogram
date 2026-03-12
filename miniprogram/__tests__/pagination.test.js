/**
 * pagination behavior 单元测试
 * 测试游标分页逻辑（不依赖 wx API，仅测试纯逻辑函数）
 */
const pagination = require('../behaviors/pagination')

describe('behaviors/pagination', () => {
  describe('createPaginationState', () => {
    it('应返回初始分页状态', () => {
      const state = pagination.createPaginationState()
      expect(state.list).toEqual([])
      expect(state.cursor).toBeNull()
      expect(state.hasMore).toBe(true)
      expect(state.loading).toBe(false)
    })

    it('返回的状态应不可变', () => {
      const state = pagination.createPaginationState()
      state.list = [1, 2, 3]
      expect(pagination.createPaginationState().list).toEqual([])
    })
  })

  describe('appendPage', () => {
    it('应将新数据追加到列表末尾并返回新对象', () => {
      const oldState = pagination.createPaginationState()
      const newItems = [{ _id: 'a' }, { _id: 'b' }]
      const newState = pagination.appendPage(oldState, newItems, 2)

      expect(newState.list).toHaveLength(2)
      expect(newState.list[0]._id).toBe('a')
      expect(newState.cursor).toBe('b')
      expect(newState.hasMore).toBe(true)
      expect(newState.loading).toBe(false)
    })

    it('不应修改原始状态', () => {
      const oldState = pagination.createPaginationState()
      const newItems = [{ _id: 'x' }]
      pagination.appendPage(oldState, newItems, 10)

      expect(oldState.list).toEqual([])
      expect(oldState.cursor).toBeNull()
    })

    it('返回数量小于 pageSize 时 hasMore 应为 false', () => {
      const oldState = pagination.createPaginationState()
      const newItems = [{ _id: 'a' }, { _id: 'b' }]
      const newState = pagination.appendPage(oldState, newItems, 10)

      expect(newState.hasMore).toBe(false)
    })

    it('返回数量等于 pageSize 时 hasMore 应为 true', () => {
      const items = Array.from({ length: 10 }, (_, i) => ({ _id: String(i) }))
      const state = pagination.appendPage(pagination.createPaginationState(), items, 10)
      expect(state.hasMore).toBe(true)
    })

    it('空数组应设置 hasMore 为 false', () => {
      const state = pagination.appendPage(pagination.createPaginationState(), [], 10)
      expect(state.hasMore).toBe(false)
      expect(state.list).toEqual([])
    })

    it('应累积多页数据', () => {
      const page1 = Array.from({ length: 10 }, (_, i) => ({ _id: 'p1_' + i }))
      const state1 = pagination.appendPage(pagination.createPaginationState(), page1, 10)
      expect(state1.list).toHaveLength(10)
      expect(state1.cursor).toBe('p1_9')

      const page2 = Array.from({ length: 10 }, (_, i) => ({ _id: 'p2_' + i }))
      const state2 = pagination.appendPage(state1, page2, 10)
      expect(state2.list).toHaveLength(20)
      expect(state2.cursor).toBe('p2_9')
    })
  })

  describe('resetPagination', () => {
    it('应重置为初始状态', () => {
      const items = [{ _id: 'a' }]
      const state = pagination.appendPage(pagination.createPaginationState(), items, 10)
      const reset = pagination.resetPagination(state)

      expect(reset.list).toEqual([])
      expect(reset.cursor).toBeNull()
      expect(reset.hasMore).toBe(true)
      expect(reset.loading).toBe(false)
    })
  })

  describe('setLoading', () => {
    it('应设置 loading 状态并返回新对象', () => {
      const state = pagination.createPaginationState()
      const loading = pagination.setLoading(state, true)

      expect(loading.loading).toBe(true)
      expect(state.loading).toBe(false)
    })
  })
})
