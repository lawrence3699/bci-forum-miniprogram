/**
 * 分页逻辑（纯函数，可独立测试）
 * 游标分页：使用最后一条记录的 _id 作为游标
 * 所有函数返回新对象，不修改输入
 */

/**
 * 创建初始分页状态
 */
function createPaginationState() {
  return {
    list: [],
    cursor: null,
    hasMore: true,
    loading: false
  }
}

/**
 * 追加一页数据，返回新状态
 * @param {Object} state - 当前分页状态
 * @param {Array} newItems - 新返回的数据项
 * @param {number} pageSize - 每页大小
 * @returns {Object} 新分页状态
 */
function appendPage(state, newItems, pageSize) {
  const items = newItems || []
  const newList = state.list.concat(items)
  const lastItem = items.length > 0 ? items[items.length - 1] : null
  return {
    list: newList,
    cursor: lastItem ? lastItem._id : state.cursor,
    hasMore: items.length >= pageSize,
    loading: false
  }
}

/**
 * 重置分页状态
 */
function resetPagination() {
  return createPaginationState()
}

/**
 * 设置 loading 状态，返回新对象
 */
function setLoading(state, loading) {
  return {
    list: state.list,
    cursor: state.cursor,
    hasMore: state.hasMore,
    loading: loading
  }
}

module.exports = {
  createPaginationState: createPaginationState,
  appendPage: appendPage,
  resetPagination: resetPagination,
  setLoading: setLoading
}
