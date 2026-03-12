/**
 * 搜索页 — 搜索帖子 + 分类快捷筛选
 * 搜索历史本地存储 + 帖子结果列表
 */
const { CATEGORIES, CLOUD_FUNCTIONS, ROUTES, LIMITS } = require('../../config/constants')
const { callFunction } = require('../../config/api')

const STORAGE_KEY = 'search_history'
const MAX_HISTORY = 10

const categoryList = Object.keys(CATEGORIES).map(function (key) {
  return Object.assign({}, CATEGORIES[key], { key: key })
})

Page({
  data: {
    keyword: '',
    selectedCategory: '',
    results: [],
    categoryList: categoryList,
    searchHistory: [],
    loading: false,
    hasSearched: false,
    loadingMore: false,
    hasMore: true,
    nextCursor: null,
    isEmpty: false
  },

  onLoad: function (options) {
    const history = _getSearchHistory()
    this.setData({ searchHistory: history })

    if (options && options.keyword) {
      this.setData({ keyword: options.keyword })
      this._doSearch(true)
    }
  },

  /**
   * 搜索栏输入回调
   */
  onSearchInput: function (e) {
    const value = (e.detail && e.detail.value) || ''
    this.setData({ keyword: value })
  },

  /**
   * 搜索栏确认回调
   */
  onSearchConfirm: function () {
    this._doSearch(true)
  },

  /**
   * 搜索栏清空回调
   */
  onSearchClear: function () {
    this.setData({
      keyword: '',
      results: [],
      hasSearched: false,
      isEmpty: false,
      selectedCategory: ''
    })
  },

  /**
   * 点击分类快捷筛选
   */
  onCategoryTap: function (e) {
    const key = e.currentTarget.dataset.key
    if (!key) {
      return
    }

    const newCategory = key === this.data.selectedCategory ? '' : key
    this.setData({ selectedCategory: newCategory })
    this._doSearch(true)
  },

  /**
   * 点击历史记录
   */
  onHistoryTap: function (e) {
    const keyword = e.currentTarget.dataset.keyword
    if (!keyword) {
      return
    }
    this.setData({ keyword: keyword })
    this._doSearch(true)
  },

  /**
   * 清空搜索历史
   */
  onClearHistory: function () {
    wx.setStorageSync(STORAGE_KEY, [])
    this.setData({ searchHistory: [] })
  },

  /**
   * 触底加载更多
   */
  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loadingMore) {
      this._doSearch(false)
    }
  },

  /**
   * 点击帖子卡片 → 跳转详情
   */
  onPostTap: function (e) {
    const post = e.detail && e.detail.post
    if (!post) {
      return
    }
    wx.navigateTo({
      url: ROUTES.POST_DETAIL + '?id=' + post._id
    })
  },

  /**
   * 执行搜索（加载帖子列表）
   * @param {boolean} isRefresh 是否重新搜索
   */
  _doSearch: function (isRefresh) {
    const self = this
    const keyword = self.data.keyword.trim()
    const category = self.data.selectedCategory

    if (!keyword && !category) {
      return
    }

    // 保存搜索历史
    if (keyword && isRefresh) {
      _saveSearchHistory(keyword)
      const history = _getSearchHistory()
      self.setData({ searchHistory: history })
    }

    if (isRefresh) {
      self.setData({
        loading: true,
        hasSearched: true,
        nextCursor: null,
        results: []
      })
    } else {
      self.setData({ loadingMore: true })
    }

    const params = {
      action: 'list',
      pageSize: LIMITS.PAGE_SIZE
    }

    if (category) {
      params.category = category
    }

    if (!isRefresh && self.data.nextCursor) {
      params.cursor = self.data.nextCursor
    }

    callFunction(CLOUD_FUNCTIONS.POST_QUERY, params)
      .then(function (result) {
        const newPosts = (result.data && result.data.posts) || []

        // 客户端关键词过滤（云 DB 无全文搜索）
        const filtered = keyword
          ? newPosts.filter(function (post) {
              const title = (post.title || '').toLowerCase()
              const content = (post.content || '').toLowerCase()
              const kw = keyword.toLowerCase()
              return title.indexOf(kw) !== -1 || content.indexOf(kw) !== -1
            })
          : newPosts

        const allResults = isRefresh
          ? filtered
          : self.data.results.concat(filtered)

        self.setData({
          results: allResults,
          nextCursor: result.data && result.data.nextCursor,
          hasMore: (result.data && result.data.hasMore) || false,
          loading: false,
          loadingMore: false,
          isEmpty: allResults.length === 0
        })
      })
      .catch(function () {
        self.setData({ loading: false, loadingMore: false })
      })
  }
})

/**
 * 获取搜索历史
 */
function _getSearchHistory() {
  try {
    const raw = wx.getStorageSync(STORAGE_KEY)
    if (Array.isArray(raw)) {
      return raw.slice(0, MAX_HISTORY)
    }
    return []
  } catch (err) {
    return []
  }
}

/**
 * 保存搜索关键词到历史
 */
function _saveSearchHistory(keyword) {
  try {
    const history = _getSearchHistory()
    const filtered = history.filter(function (item) {
      return item !== keyword
    })
    const updated = [keyword].concat(filtered).slice(0, MAX_HISTORY)
    wx.setStorageSync(STORAGE_KEY, updated)
  } catch (err) {
    // 存储失败时静默处理，不影响主流程
  }
}
