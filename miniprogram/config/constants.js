/**
 * 全局常量定义
 * 所有对象通过 Object.freeze 深冻结，确保不可变
 */

const CATEGORIES = Object.freeze({
  'bci-research': Object.freeze({
    key: 'bci-research',
    name: 'BCI 研究动态',
    description: '脑机接口前沿研究与技术进展',
    color: '#2B6CB0',
    icon: 'brain-circuit',
    sortOrder: 1
  }),
  'epilepsy': Object.freeze({
    key: 'epilepsy',
    name: '癫痫交流',
    description: '癫痫患者互助交流与经验分享',
    color: '#9F7AEA',
    icon: 'heartbeat',
    sortOrder: 2
  }),
  'parkinsons': Object.freeze({
    key: 'parkinsons',
    name: '帕金森病',
    description: '帕金森病患者交流与康复经验',
    color: '#ED8936',
    icon: 'hand-holding-heart',
    sortOrder: 3
  }),
  'stroke': Object.freeze({
    key: 'stroke',
    name: '中风康复',
    description: '中风后康复训练与生活指导',
    color: '#E53E3E',
    icon: 'hospital',
    sortOrder: 4
  }),
  'neural-prosthetics': Object.freeze({
    key: 'neural-prosthetics',
    name: '神经假体',
    description: '神经假体与辅助设备讨论',
    color: '#319795',
    icon: 'microchip',
    sortOrder: 5
  }),
  'brain-health': Object.freeze({
    key: 'brain-health',
    name: '脑健康综合',
    description: '脑部健康知识与预防保健',
    color: '#38A169',
    icon: 'brain',
    sortOrder: 6
  }),
  'caregiver': Object.freeze({
    key: 'caregiver',
    name: '护理者互助',
    description: '照护者经验分享与心理支持',
    color: '#D69E2E',
    icon: 'hands-helping',
    sortOrder: 7
  })
})

const ROLES = Object.freeze({
  USER: 'user',
  ADMIN: 'admin'
})

const LIMITS = Object.freeze({
  POST_CONTENT_MAX: 2000,
  COMMENT_MAX: 500,
  IMAGE_MAX_COUNT: 9,
  PAGE_SIZE: 10,
  BIO_MAX: 200,
  NICKNAME_MAX: 20,
  RATE_LIMIT_POSTS_PER_HOUR: 10,
  RATE_LIMIT_COMMENTS_PER_HOUR: 60,
  RATE_LIMIT_LIKES_PER_HOUR: 120
})

const CLOUD_FUNCTIONS = Object.freeze({
  USER_AUTH: 'user-auth',
  POST_CREATE: 'post-create',
  POST_QUERY: 'post-query',
  POST_ACTION: 'post-action',
  COMMENT_MANAGE: 'comment-manage',
  CONTENT_MODERATE: 'content-moderate',
  NOTIFICATION_SEND: 'notification-send',
  NEWS_FETCH: 'news-fetch',
  ADMIN_OPS: 'admin-ops',
  READ_COUNT: 'read-count'
})

const NOTIFICATION_TYPES = Object.freeze({
  LIKE: 'like',
  COMMENT: 'comment',
  REPLY: 'reply',
  SYSTEM: 'system'
})

const REPORT_REASONS = Object.freeze([
  Object.freeze({ key: 'spam', label: '垃圾广告' }),
  Object.freeze({ key: 'harassment', label: '骚扰辱骂' }),
  Object.freeze({ key: 'misinformation', label: '虚假信息' }),
  Object.freeze({ key: 'inappropriate', label: '不当内容' }),
  Object.freeze({ key: 'other', label: '其他原因' })
])

const DISCLAIMER_TEXT = '本论坛仅供信息交流与社区互助，不构成任何医疗建议。如有健康问题，请咨询专业医疗人员。'

const ROUTES = Object.freeze({
  FEED: '/pages/feed/feed',
  NEWS: '/pages/news/news',
  NOTIFICATIONS: '/pages/notifications/notifications',
  PROFILE: '/pages/profile/profile',
  CREATE: '/pages/create/create',
  POST_DETAIL: '/pages/post-detail/post-detail',
  ARTICLE_DETAIL: '/pages/news/article-detail/article-detail',
  CATEGORY: '/pages/category/category',
  SEARCH: '/pages/search/search',
  EDIT_PROFILE: '/pages/profile/edit-profile/edit-profile',
  MY_POSTS: '/pages/profile/my-posts/my-posts',
  MY_COLLECTIONS: '/pages/profile/my-collections/my-collections',
  MY_COMMENTS: '/pages/profile/my-comments/my-comments',
  ADMIN: '/pages/admin/admin'
})

const DEFAULT_CATEGORY = Object.freeze({
  name: '未分类',
  color: '#718096'
})

module.exports = {
  CATEGORIES,
  ROLES,
  LIMITS,
  CLOUD_FUNCTIONS,
  NOTIFICATION_TYPES,
  REPORT_REASONS,
  DISCLAIMER_TEXT,
  ROUTES,
  DEFAULT_CATEGORY
}
