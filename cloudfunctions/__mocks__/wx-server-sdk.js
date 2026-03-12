/**
 * wx-server-sdk mock for unit testing cloud functions
 * Provides chainable database query builder and common SDK methods
 */

let mockData = []
let mockCount = 0
let mockContext = { OPENID: 'test-openid-123' }
let mockMsgSecCheckResult = { result: { suggest: 'pass' } }

/**
 * Creates a chainable query builder that records operations
 */
function createQueryChain(data) {
  const chain = {
    _filter: null,
    _orderBy: null,
    _limit: null,
    _skip: null,
    _fields: null,

    where: function (filter) {
      chain._filter = filter
      return chain
    },
    orderBy: function () {
      return chain
    },
    limit: function (n) {
      chain._limit = n
      return chain
    },
    skip: function (n) {
      chain._skip = n
      return chain
    },
    field: function (fields) {
      chain._fields = fields
      return chain
    },
    get: jest.fn(function () {
      return Promise.resolve({ data: data || mockData })
    }),
    count: jest.fn(function () {
      return Promise.resolve({ total: mockCount })
    }),
    add: jest.fn(function (params) {
      return Promise.resolve({ _id: 'mock-id-' + Date.now() })
    }),
    update: jest.fn(function () {
      return Promise.resolve({ stats: { updated: 1 } })
    }),
    remove: jest.fn(function () {
      return Promise.resolve({ stats: { removed: 1 } })
    }),
    doc: function (id) {
      return {
        get: jest.fn(function () {
          const found = (data || mockData).find(function (d) { return d._id === id })
          if (found) return Promise.resolve({ data: found })
          return Promise.reject(new Error('Document not found'))
        }),
        update: jest.fn(function () {
          return Promise.resolve({ stats: { updated: 1 } })
        }),
        remove: jest.fn(function () {
          return Promise.resolve({ stats: { removed: 1 } })
        })
      }
    }
  }
  return chain
}

const collections = {}

const db = {
  collection: jest.fn(function (name) {
    if (!collections[name]) {
      collections[name] = createQueryChain()
    }
    return collections[name]
  }),
  command: {
    inc: jest.fn(function (n) { return { $inc: n } }),
    gte: jest.fn(function (v) { return { $gte: v } }),
    lt: jest.fn(function (v) { return { $lt: v } }),
    neq: jest.fn(function (v) { return { $neq: v } }),
    in: jest.fn(function (arr) { return { $in: arr } }),
    aggregate: {}
  },
  serverDate: jest.fn(function () { return new Date() })
}

const cloud = {
  init: jest.fn(),
  DYNAMIC_CURRENT_ENV: 'test-env',
  database: jest.fn(function () { return db }),
  getWXContext: jest.fn(function () { return Object.assign({}, mockContext) }),
  openapi: {
    security: {
      msgSecCheck: jest.fn(function () {
        return Promise.resolve(mockMsgSecCheckResult)
      })
    }
  },
  callFunction: jest.fn(function (params) {
    return Promise.resolve({ result: { pass: true } })
  })
}

// Test helpers to configure mock state
cloud.__setMockData = function (data) { mockData = data }
cloud.__setMockCount = function (count) { mockCount = count }
cloud.__setMockContext = function (ctx) { mockContext = ctx }
cloud.__setMockMsgSecCheck = function (result) { mockMsgSecCheckResult = result }
cloud.__getCollection = function (name) { return collections[name] }
cloud.__resetCollections = function () {
  Object.keys(collections).forEach(function (key) {
    delete collections[key]
  })
}
cloud.__db = db

module.exports = cloud
