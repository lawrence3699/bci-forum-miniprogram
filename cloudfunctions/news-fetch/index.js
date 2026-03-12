const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command
const DEFAULT_PAGE_SIZE = 20

/**
 * Verify that the caller is an admin user.
 */
const verifyAdmin = async (openid) => {
  try {
    const result = await db.collection('users')
      .where({ _openid: openid, isAdmin: true })
      .limit(1)
      .get()

    return result.data.length > 0
  } catch (err) {
    console.error('Admin verification failed:', err)
    return false
  }
}

/**
 * List news articles, paginated, newest first.
 * Optional filter by isFeatured.
 */
const handleList = async (event) => {
  const { pageNum, pageSize, isFeatured } = event
  const limit = Math.min(pageSize || DEFAULT_PAGE_SIZE, 100)
  const page = Math.max(pageNum || 1, 1)
  const skip = (page - 1) * limit

  try {
    const whereCondition = isFeatured !== undefined
      ? { isFeatured: Boolean(isFeatured) }
      : {}

    const countResult = await db.collection('news_articles')
      .where(whereCondition)
      .count()

    const result = await db.collection('news_articles')
      .where(whereCondition)
      .orderBy('createdAt', 'desc')
      .skip(skip)
      .limit(limit)
      .get()

    return {
      success: true,
      data: {
        articles: result.data,
        total: countResult.total,
        page,
        pageSize: limit,
        hasMore: skip + result.data.length < countResult.total
      }
    }
  } catch (err) {
    console.error('Failed to list news articles:', err)
    return { success: false, message: '获取新闻列表失败' }
  }
}

/**
 * Get single article by _id and increment readCount.
 */
const handleDetail = async (event) => {
  const { articleId } = event

  if (!articleId) {
    return { success: false, message: '缺少文章ID' }
  }

  try {
    const result = await db.collection('news_articles')
      .doc(articleId)
      .get()

    try {
      await db.collection('news_articles').doc(articleId).update({
        data: { readCount: _.inc(1) }
      })
    } catch (err) {
      console.error('Failed to increment readCount:', err)
    }

    return { success: true, data: result.data }
  } catch (err) {
    console.error('Failed to get article detail:', err)
    return { success: false, message: '获取文章详情失败' }
  }
}

/**
 * Admin only: create a new article.
 */
const handleCreate = async (event, openid) => {
  const isAdmin = await verifyAdmin(openid)
  if (!isAdmin) {
    return { success: false, message: '需要管理员权限' }
  }

  const { title, summary, content, coverImage, source, category } = event

  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    return { success: false, message: '文章标题不能为空' }
  }

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return { success: false, message: '文章内容不能为空' }
  }

  try {
    const now = db.serverDate()
    const articleData = {
      _openid: openid,
      title: title.trim(),
      summary: (summary || '').trim(),
      content: content.trim(),
      coverImage: coverImage || '',
      source: (source || '').trim(),
      category: category || '',
      isFeatured: false,
      readCount: 0,
      likeCount: 0,
      createdAt: now,
      updatedAt: now
    }

    const result = await db.collection('news_articles').add({
      data: articleData
    })

    return {
      success: true,
      data: { _id: result._id }
    }
  } catch (err) {
    console.error('Failed to create article:', err)
    return { success: false, message: '创建文章失败' }
  }
}

/**
 * Admin only: update article fields.
 */
const handleUpdate = async (event, openid) => {
  const isAdmin = await verifyAdmin(openid)
  if (!isAdmin) {
    return { success: false, message: '需要管理员权限' }
  }

  const { articleId, title, summary, content, coverImage, source, category, isFeatured } = event

  if (!articleId) {
    return { success: false, message: '缺少文章ID' }
  }

  try {
    const updateData = { updatedAt: db.serverDate() }

    if (title !== undefined) { updateData.title = title.trim() }
    if (summary !== undefined) { updateData.summary = summary.trim() }
    if (content !== undefined) { updateData.content = content.trim() }
    if (coverImage !== undefined) { updateData.coverImage = coverImage }
    if (source !== undefined) { updateData.source = source.trim() }
    if (category !== undefined) { updateData.category = category }
    if (isFeatured !== undefined) { updateData.isFeatured = Boolean(isFeatured) }

    await db.collection('news_articles').doc(articleId).update({
      data: updateData
    })

    return { success: true, data: { updated: articleId } }
  } catch (err) {
    console.error('Failed to update article:', err)
    return { success: false, message: '更新文章失败' }
  }
}

/**
 * Admin only: delete article.
 */
const handleDelete = async (event, openid) => {
  const isAdmin = await verifyAdmin(openid)
  if (!isAdmin) {
    return { success: false, message: '需要管理员权限' }
  }

  const { articleId } = event

  if (!articleId) {
    return { success: false, message: '缺少文章ID' }
  }

  try {
    await db.collection('news_articles').doc(articleId).remove()

    return { success: true, data: { deleted: articleId } }
  } catch (err) {
    console.error('Failed to delete article:', err)
    return { success: false, message: '删除文章失败' }
  }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event

  switch (action) {
    case 'list':
      return handleList(event)
    case 'detail':
      return handleDetail(event)
    case 'create':
      return handleCreate(event, OPENID)
    case 'update':
      return handleUpdate(event, OPENID)
    case 'delete':
      return handleDelete(event, OPENID)
    default:
      return { success: false, message: `未知操作: ${action}` }
  }
}
