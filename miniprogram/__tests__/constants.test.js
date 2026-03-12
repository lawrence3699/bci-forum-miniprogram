/**
 * constants.js 单元测试
 * 验证所有常量定义正确、不可变
 */
const constants = require('../config/constants')

describe('config/constants', () => {
  describe('CATEGORIES', () => {
    it('应包含所有 7 个分类', () => {
      expect(Object.keys(constants.CATEGORIES)).toHaveLength(7)
    })

    it('每个分类应有 key/name/description/color/icon/sortOrder', () => {
      const requiredFields = ['key', 'name', 'description', 'color', 'icon', 'sortOrder']
      Object.values(constants.CATEGORIES).forEach(cat => {
        requiredFields.forEach(field => {
          expect(cat).toHaveProperty(field)
        })
      })
    })

    it('应包含 bci-research 分类', () => {
      expect(constants.CATEGORIES['bci-research']).toBeDefined()
      expect(constants.CATEGORIES['bci-research'].name).toBe('BCI 研究动态')
    })

    it('应包含 epilepsy 分类', () => {
      expect(constants.CATEGORIES['epilepsy']).toBeDefined()
      expect(constants.CATEGORIES['epilepsy'].name).toBe('癫痫交流')
    })

    it('应包含 parkinsons 分类', () => {
      expect(constants.CATEGORIES['parkinsons']).toBeDefined()
    })

    it('应包含 stroke 分类', () => {
      expect(constants.CATEGORIES['stroke']).toBeDefined()
    })

    it('应包含 neural-prosthetics 分类', () => {
      expect(constants.CATEGORIES['neural-prosthetics']).toBeDefined()
    })

    it('应包含 brain-health 分类', () => {
      expect(constants.CATEGORIES['brain-health']).toBeDefined()
    })

    it('应包含 caregiver 分类', () => {
      expect(constants.CATEGORIES['caregiver']).toBeDefined()
    })

    it('CATEGORIES 对象应不可变', () => {
      constants.CATEGORIES.newKey = 'test'
      expect(constants.CATEGORIES.newKey).toBeUndefined()
    })

    it('每个分类对象应不可变', () => {
      const original = constants.CATEGORIES['bci-research'].name
      constants.CATEGORIES['bci-research'].name = '修改'
      expect(constants.CATEGORIES['bci-research'].name).toBe(original)
    })
  })

  describe('ROLES', () => {
    it('应包含 user 和 admin 两种角色', () => {
      expect(constants.ROLES.USER).toBe('user')
      expect(constants.ROLES.ADMIN).toBe('admin')
    })

    it('ROLES 对象应不可变', () => {
      constants.ROLES.NEW_ROLE = 'hacker'
      expect(constants.ROLES.NEW_ROLE).toBeUndefined()
    })
  })

  describe('LIMITS', () => {
    it('应定义帖子内容最大长度', () => {
      expect(constants.LIMITS.POST_CONTENT_MAX).toBe(2000)
    })

    it('应定义评论最大长度', () => {
      expect(constants.LIMITS.COMMENT_MAX).toBe(500)
    })

    it('应定义图片最大数量', () => {
      expect(constants.LIMITS.IMAGE_MAX_COUNT).toBe(9)
    })

    it('应定义每页加载数量', () => {
      expect(constants.LIMITS.PAGE_SIZE).toBe(10)
    })

    it('LIMITS 对象应不可变', () => {
      constants.LIMITS.PAGE_SIZE = 999
      expect(constants.LIMITS.PAGE_SIZE).toBe(10)
    })
  })

  describe('CLOUD_FUNCTIONS', () => {
    it('应定义所有云函数名称', () => {
      expect(constants.CLOUD_FUNCTIONS.USER_AUTH).toBeDefined()
      expect(constants.CLOUD_FUNCTIONS.POST_CREATE).toBeDefined()
      expect(constants.CLOUD_FUNCTIONS.POST_QUERY).toBeDefined()
      expect(constants.CLOUD_FUNCTIONS.POST_ACTION).toBeDefined()
      expect(constants.CLOUD_FUNCTIONS.COMMENT_MANAGE).toBeDefined()
      expect(constants.CLOUD_FUNCTIONS.CONTENT_MODERATE).toBeDefined()
      expect(constants.CLOUD_FUNCTIONS.NOTIFICATION_SEND).toBeDefined()
      expect(constants.CLOUD_FUNCTIONS.NEWS_FETCH).toBeDefined()
      expect(constants.CLOUD_FUNCTIONS.ADMIN_OPS).toBeDefined()
      expect(constants.CLOUD_FUNCTIONS.READ_COUNT).toBeDefined()
    })

    it('CLOUD_FUNCTIONS 对象应不可变', () => {
      constants.CLOUD_FUNCTIONS.HACK = 'evil'
      expect(constants.CLOUD_FUNCTIONS.HACK).toBeUndefined()
    })
  })

  describe('NOTIFICATION_TYPES', () => {
    it('应定义通知类型', () => {
      expect(constants.NOTIFICATION_TYPES.LIKE).toBeDefined()
      expect(constants.NOTIFICATION_TYPES.COMMENT).toBeDefined()
      expect(constants.NOTIFICATION_TYPES.REPLY).toBeDefined()
      expect(constants.NOTIFICATION_TYPES.SYSTEM).toBeDefined()
    })
  })

  describe('REPORT_REASONS', () => {
    it('应定义举报原因', () => {
      expect(Array.isArray(constants.REPORT_REASONS)).toBe(true)
      expect(constants.REPORT_REASONS.length).toBeGreaterThanOrEqual(4)
    })

    it('每个原因应有 key 和 label', () => {
      constants.REPORT_REASONS.forEach(reason => {
        expect(reason).toHaveProperty('key')
        expect(reason).toHaveProperty('label')
      })
    })
  })

  describe('DISCLAIMER_TEXT', () => {
    it('应定义免责声明文本', () => {
      expect(typeof constants.DISCLAIMER_TEXT).toBe('string')
      expect(constants.DISCLAIMER_TEXT.length).toBeGreaterThan(10)
    })
  })

  describe('ROUTES', () => {
    it('应定义所有 14 个页面路由', () => {
      expect(Object.keys(constants.ROUTES)).toHaveLength(14)
    })

    it('应包含核心路由', () => {
      expect(constants.ROUTES.FEED).toBe('/pages/feed/feed')
      expect(constants.ROUTES.PROFILE).toBe('/pages/profile/profile')
      expect(constants.ROUTES.CREATE).toBe('/pages/create/create')
      expect(constants.ROUTES.ADMIN).toBe('/pages/admin/admin')
      expect(constants.ROUTES.EDIT_PROFILE).toBe('/pages/profile/edit-profile/edit-profile')
      expect(constants.ROUTES.ARTICLE_DETAIL).toBe('/pages/news/article-detail/article-detail')
    })

    it('ROUTES 对象应不可变', () => {
      constants.ROUTES.HACK = '/pages/hack/hack'
      expect(constants.ROUTES.HACK).toBeUndefined()
    })
  })

  describe('DEFAULT_CATEGORY', () => {
    it('应有 name 和 color', () => {
      expect(constants.DEFAULT_CATEGORY.name).toBe('未分类')
      expect(constants.DEFAULT_CATEGORY.color).toBeDefined()
    })

    it('DEFAULT_CATEGORY 对象应不可变', () => {
      constants.DEFAULT_CATEGORY.name = '已修改'
      expect(constants.DEFAULT_CATEGORY.name).toBe('未分类')
    })
  })
})
