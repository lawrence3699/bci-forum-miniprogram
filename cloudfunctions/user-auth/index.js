const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

const BIO_MAX_LENGTH = 200
const NICKNAME_MAX_LENGTH = 20
const DEFAULT_ROLE = 'user'

/**
 * Extract and validate OPENID from WeChat context.
 * Returns { openid } or throws an error.
 */
function getOpenid() {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) {
    throw new Error('Unable to identify user: OPENID is missing')
  }
  return OPENID
}

/**
 * Login: find existing user or create a new one.
 */
async function handleLogin() {
  const openid = getOpenid()
  const usersCollection = db.collection('users')

  const { data: existingUsers } = await usersCollection
    .where({ _openid: openid })
    .limit(1)
    .get()

  if (existingUsers.length > 0) {
    return { success: true, data: existingUsers[0] }
  }

  const now = db.serverDate()
  const newUser = {
    _openid: openid,
    nickName: '',
    avatarUrl: '',
    bio: '',
    role: DEFAULT_ROLE,
    isAdmin: false,
    createdAt: now,
    updatedAt: now
  }

  const { _id } = await usersCollection.add({ data: newUser })
  const createdUser = { ...newUser, _id }

  return { success: true, data: createdUser }
}

/**
 * Update the current user's profile fields.
 * Only nickName, avatarUrl, and bio are allowed.
 */
async function handleUpdateProfile(event) {
  const openid = getOpenid()
  const { nickName, avatarUrl, bio } = event

  const updates = {}

  if (nickName !== undefined) {
    if (typeof nickName !== 'string') {
      return { success: false, message: 'nickName must be a string' }
    }
    if (nickName.length > NICKNAME_MAX_LENGTH) {
      return {
        success: false,
        message: `nickName must be ${NICKNAME_MAX_LENGTH} characters or less`
      }
    }
    updates.nickName = nickName
  }

  if (avatarUrl !== undefined) {
    if (typeof avatarUrl !== 'string') {
      return { success: false, message: 'avatarUrl must be a string' }
    }
    updates.avatarUrl = avatarUrl
  }

  if (bio !== undefined) {
    if (typeof bio !== 'string') {
      return { success: false, message: 'bio must be a string' }
    }
    if (bio.length > BIO_MAX_LENGTH) {
      return {
        success: false,
        message: `bio must be ${BIO_MAX_LENGTH} characters or less`
      }
    }
    updates.bio = bio
  }

  if (Object.keys(updates).length === 0) {
    return { success: false, message: 'No valid fields to update' }
  }

  updates.updatedAt = db.serverDate()

  const { stats } = await db.collection('users')
    .where({ _openid: openid })
    .update({ data: updates })

  if (stats.updated === 0) {
    return { success: false, message: 'User not found' }
  }

  const { data: updatedUsers } = await db.collection('users')
    .where({ _openid: openid })
    .limit(1)
    .get()

  return { success: true, data: updatedUsers[0] }
}

/**
 * Get the current user's profile.
 */
async function handleGetProfile() {
  const openid = getOpenid()

  const { data: users } = await db.collection('users')
    .where({ _openid: openid })
    .limit(1)
    .get()

  if (users.length === 0) {
    return { success: false, message: 'User not found' }
  }

  return { success: true, data: users[0] }
}

const ACTION_HANDLERS = Object.freeze({
  login: handleLogin,
  updateProfile: handleUpdateProfile,
  getProfile: handleGetProfile
})

exports.main = async (event) => {
  try {
    const { action } = event

    const handler = ACTION_HANDLERS[action]
    if (!handler) {
      return { success: false, message: `Unknown action: ${action}` }
    }

    return await handler(event)
  } catch (error) {
    console.error('[user-auth] Error:', error)
    return { success: false, message: error.message || 'Internal server error' }
  }
}
