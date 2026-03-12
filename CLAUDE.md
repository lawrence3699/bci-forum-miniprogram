# CLAUDE.md — BCI 脑健康论坛小程序

## 项目概述

微信小程序论坛，面向脑机接口(BCI)新闻传播及脑部疾病患者交流社区。
技术栈：WXML、WXSS、JS、微信云开发（无框架依赖）。
纯中文界面，仅管理员可手动发布新闻文章，首次打开弹出免责声明。

## 构建 & 运行

1. **打开项目**：微信开发者工具 → 导入项目 → 选择项目根目录
2. **云开发配置**：云开发控制台 → 创建环境 → `app.js` 中 `wx.cloud.init({ env: '<ENV_ID>' })`
3. **云函数部署**：右键 `cloudfunctions/` 下每个目录 → "上传并部署：云端安装依赖"
4. **数据库初始化**：云开发控制台 → 创建下列集合（见"数据库集合"章节）
5. **预览**：工具栏 → 预览（生成真机测试二维码）
6. **运行测试**：`npm install && npm test`（覆盖率报告：`npm run test:coverage`）

## 项目架构

```
bci-forum-miniprogram/
├── miniprogram/
│   ├── config/               — 常量定义、API 封装、主题配置
│   │   ├── constants.js      — CATEGORIES, ROLES, LIMITS, CLOUD_FUNCTIONS, ROUTES 等
│   │   ├── api.js            — 云函数调用封装（callFunction + 10 个便捷方法）
│   │   └── theme.js          — 设计 Token（COLORS, SPACING, FONT_SIZES 等）
│   ├── utils/                — 纯工具函数（无副作用）
│   │   ├── validation.js     — 7 个校验函数（返回 { valid, message }）
│   │   ├── date.js           — 日期格式化（相对时间、绝对时间）
│   │   ├── error-handler.js  — 统一错误处理（showError, handleCloudError）
│   │   └── admin-article.js  — 管理员文章操作辅助（UI 耦合，排除测试覆盖）
│   ├── behaviors/            — 纯函数式可复用逻辑
│   │   ├── pagination.js     — 游标分页（createPaginationState, appendPage, resetPagination）
│   │   ├── post-actions.js   — 帖子交互（toggleLike, toggleCollect, updatePostInList）
│   │   └── auth-guard.js     — 鉴权守卫（isLoggedIn, isAdmin, requireAuth, requireAdmin）
│   ├── components/           — 11 个自定义组件（见"组件 API"章节）
│   ├── pages/                — 14 个页面（见"路由定义"章节）
│   ├── custom-tab-bar/       — 自定义底部导航栏（含凸起中心 + 按钮）
│   ├── images/               — 图标和图片资源
│   └── __tests__/            — 9 个工具函数单元测试文件
├── cloudfunctions/           — 10 个云函数（见"云函数 API"章节）
│   ├── __tests__/            — 3 个云函数测试文件
│   └── __mocks__/            — wx-server-sdk 模拟（链式查询构建器）
└── package.json              — Jest 配置 + 测试命令
```

## 路由定义

14 个页面，4 个 Tab 页 + 10 个子页面：

| 常量名 | 路径 | 类型 | 说明 |
|--------|------|------|------|
| `FEED` | `pages/feed/feed` | Tab | 社区动态（帖子列表 + 分类筛选） |
| `NEWS` | `pages/news/news` | Tab | 新闻资讯列表 |
| `NOTIFICATIONS` | `pages/notifications/notifications` | Tab | 通知中心 |
| `PROFILE` | `pages/profile/profile` | Tab | 个人中心 |
| `CREATE` | `pages/create/create` | 子页面 | 发帖页（通过中心 + 按钮进入） |
| `POST_DETAIL` | `pages/post-detail/post-detail` | 子页面 | 帖子详情 |
| `ARTICLE_DETAIL` | `pages/news/article-detail/article-detail` | 子页面 | 文章详情 |
| `CATEGORY` | `pages/category/category` | 子页面 | 分类帖子列表 |
| `SEARCH` | `pages/search/search` | 子页面 | 搜索页 |
| `EDIT_PROFILE` | `pages/profile/edit-profile/edit-profile` | 子页面 | 编辑资料 |
| `MY_POSTS` | `pages/profile/my-posts/my-posts` | 子页面 | 我的帖子 |
| `MY_COLLECTIONS` | `pages/profile/my-collections/my-collections` | 子页面 | 我的收藏 |
| `MY_COMMENTS` | `pages/profile/my-comments/my-comments` | 子页面 | 我的评论 |
| `ADMIN` | `pages/admin/admin` | 子页面 | 管理后台（仅管理员可见） |

路由常量定义在 `config/constants.js` 的 `ROUTES` 中，所有跳转必须引用该常量。

## 云函数 API 参考

所有云函数返回统一信封格式：`{ success: boolean, data?: any, message?: string }`

### user-auth（用户认证）

| Action | 参数 | 返回 data |
|--------|------|-----------|
| `login` | 无（使用 OPENID） | 用户对象（首次自动注册） |
| `updateProfile` | `nickName?`(≤20), `avatarUrl?`, `bio?`(≤200) | 更新后的用户对象 |
| `getProfile` | 无 | 用户对象 |

### post-create（创建帖子，无 action 字段）

| 参数 | 必填 | 说明 |
|------|------|------|
| `content` | 是 | 帖子内容（1-2000 字） |
| `category` | 是 | 分类 key（7 选 1） |
| `images` | 否 | 图片 URL 数组（最多 9 张） |

限流：10 帖/小时/用户。自动调用 content-moderate 进行内容审核。

### post-query（查询帖子）

| Action | 参数 | 返回 data |
|--------|------|-----------|
| `list` | `category?`, `cursor?`, `pageSize?`(≤20) | `{ posts[], nextCursor, hasMore }` |
| `detail` | `postId` | 帖子对象（含 isLiked, isCollected） |
| `userPosts` | `targetOpenid`, `cursor?`, `pageSize?` | `{ posts[], nextCursor, hasMore }` |
| `userCollections` | `cursor?`, `pageSize?` | `{ posts[], nextCursor, hasMore }` |

特性：自动附加当前用户的 isLiked / isCollected 标记；过滤 isHidden 帖子。

### post-action（帖子交互）

| Action | 参数 | 返回 data |
|--------|------|-----------|
| `like` | `postId` | `{ action: 'liked'/'unliked', isLiked }` |
| `collect` | `postId` | `{ action: 'collected'/'uncollected', isCollected }` |
| `report` | `postId`, `reason`(5 选 1), `detail?`(≤500) | 举报记录对象 |

like/collect 为切换操作，使用原子计数器 `_.inc(1)` / `_.inc(-1)`。

### comment-manage（评论管理）

| Action | 参数 | 返回 data |
|--------|------|-----------|
| `add` | `postId`, `content`(≤500), `parentCommentId?` | `{ _id }` |
| `list` | `postId`, `cursor?`, `pageSize?` | `{ comments[], nextCursor, hasMore }` |
| `delete` | `commentId` | `{ deleted: commentId }` |

add 操作：限流 60 条/小时；服务端从 users 集合派生 authorName/authorAvatar；自动内容审核。
delete 操作：验证评论所有权（`_openid === OPENID`）。

### content-moderate（内容审核，无 action 字段）

| 参数 | 返回 |
|------|------|
| `content` | `{ pass: true }` 或 `{ pass: false, reason }` |

使用微信 `openapi.security.msgSecCheck`。失败开放策略：API 异常时放行并标记 `uncertain: true`。

### notification-send（通知管理）

| Action | 参数 | 返回 data |
|--------|------|-----------|
| `create` | `recipientOpenId`, `type`(like/comment/reply/system), `postId?`, `commentId?`, `snippet?`(≤100) | `{ _id }` |
| `list` | `pageNum?`, `pageSize?` | `{ notifications[], total, page, pageSize, hasMore }` |
| `markRead` | `notificationId` | `{ marked: notificationId }` |
| `unreadCount` | 无 | `{ unreadCount }` |

create 操作：服务端从 users 集合派生 actorName/actorAvatar（忽略客户端传值）。

### news-fetch（新闻文章）

| Action | 参数 | 权限 | 返回 data |
|--------|------|------|-----------|
| `list` | `pageNum?`, `pageSize?`(≤100), `isFeatured?` | 公开 | `{ articles[], total, page, pageSize, hasMore }` |
| `detail` | `articleId` | 公开 | 文章对象（自动 +1 阅读量） |
| `create` | `title`, `content`, `summary?`, `coverImage?`, `source?`, `category?` | 管理员 | `{ _id }` |
| `update` | `articleId`, 可选字段 | 管理员 | `{ updated: articleId }` |
| `delete` | `articleId` | 管理员 | `{ deleted: articleId }` |

### admin-ops（管理操作，全部需要管理员权限）

| Action | 参数 | 返回 data |
|--------|------|-----------|
| `deletePost` | `postId` | `{ deleted, relatedDeleted: { comments, likes, collections } }` |
| `hidePost` | `postId` | `{ hidden: postId }` |
| `banUser` | `targetOpenId` | `{ banned: targetOpenId }` |
| `reviewReport` | `reportId`, `status`(reviewed/dismissed) | `{ reportId, status }` |
| `setAdmin` | `targetOpenId` | `{ newAdmin: targetOpenId }` |

deletePost 级联删除关联的评论、点赞、收藏记录。

### read-count（阅读计数，无 action 字段）

| 参数 | 返回 data |
|------|-----------|
| `postId` | `{ postId }` |

原子递增 `readCount`。需要 OPENID 认证。

## 组件 API 参考

### post-card 帖子卡片

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `post` | Object | `{}` | 帖子对象 |

| 事件 | detail | 说明 |
|------|--------|------|
| `tap` | `{ post }` | 点击卡片 |
| `like` | `{ post }` | 点击点赞 |
| `collect` | `{ post }` | 点击收藏 |
| `comment` | `{ post }` | 点击评论 |

### comment-list 评论列表

| 属性 | 类型 | 默认值 |
|------|------|--------|
| `comments` | Array | `[]` |
| `loading` | Boolean | `false` |

| 事件 | detail |
|------|--------|
| `reply` | `{ comment }` |

### comment-input 评论输入

| 属性 | 类型 | 默认值 |
|------|------|--------|
| `visible` | Boolean | `false` |
| `placeholder` | String | `'写下你的评论...'` |

| 事件 | detail |
|------|--------|
| `submit` | `{ content }` |
| `close` | 无 |

### image-uploader 图片上传

| 属性 | 类型 | 默认值 |
|------|------|--------|
| `images` | Array | `[]` |
| `maxCount` | Number | `LIMITS.IMAGE_MAX_COUNT`(9) |

| 事件 | detail |
|------|--------|
| `add` | 无 |
| `remove` | `{ index }` |

### category-pill 分类标签

| 属性 | 类型 | 默认值 |
|------|------|--------|
| `category` | String | `''` |
| `size` | String | `'normal'` |

| 事件 | detail |
|------|--------|
| `tap` | `{ category }` |

### user-badge 用户徽章

| 属性 | 类型 | 默认值 |
|------|------|--------|
| `user` | Object | `{}` |

| 事件 | detail |
|------|--------|
| `tap` | `{ user }` |

### search-bar 搜索栏

| 属性 | 类型 | 默认值 |
|------|------|--------|
| `value` | String | `''` |
| `placeholder` | String | `'搜索帖子、文章...'` |

| 事件 | detail |
|------|--------|
| `change` | `{ value }` |
| `search` | `{ value }` |
| `clear` | 无 |
| `focus` | 无 |

### empty-state 空状态

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `type` | String | `'no-posts'` | 可选：no-posts / no-comments / no-results / no-notifications / no-collections |
| `message` | String | `''` | 自定义消息（覆盖默认文案） |

无事件。

### loading-skeleton 加载骨架屏

| 属性 | 类型 | 默认值 |
|------|------|--------|
| `type` | String | `'post'` |
| `count` | Number | `3`（范围 1-10） |

支持类型：post / article / comment。无事件。

### article-card 文章卡片

| 属性 | 类型 | 默认值 |
|------|------|--------|
| `article` | Object | `{}` |

| 事件 | detail |
|------|--------|
| `tap` | `{ article }` |

### notification-dot 通知红点

| 属性 | 类型 | 默认值 |
|------|------|--------|
| `count` | Number | `0` |

`count > 99` 时显示 "99+"。无事件。

## 数据库集合

### users 用户
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | String | 自动生成 |
| `_openid` | String | 微信 OPENID |
| `nickName` | String | 昵称 |
| `avatarUrl` | String | 头像 URL |
| `bio` | String | 个人简介 |
| `role` | String | `'user'` 或 `'admin'` |
| `isBanned` | Boolean | 是否被封禁 |
| `createdAt` | Date | 注册时间 |
| `updatedAt` | Date | 最近更新 |

### posts 帖子
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | String | 自动生成 |
| `_openid` | String | 作者 OPENID |
| `content` | String | 帖子内容 |
| `category` | String | 分类 key |
| `images` | Array | 图片 URL 列表 |
| `authorName` | String | 作者昵称（服务端派生） |
| `authorAvatar` | String | 作者头像（服务端派生） |
| `likeCount` | Number | 点赞数（原子计数器） |
| `collectCount` | Number | 收藏数（原子计数器） |
| `commentCount` | Number | 评论数（原子计数器） |
| `readCount` | Number | 阅读数（原子计数器） |
| `isHidden` | Boolean | 是否被隐藏 |
| `isModerated` | Boolean | 是否已通过审核 |
| `createdAt` | Date | 创建时间 |

### comments 评论
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | String | 自动生成 |
| `_openid` | String | 评论者 OPENID |
| `postId` | String | 所属帖子 ID |
| `content` | String | 评论内容 |
| `authorName` | String | 评论者昵称（服务端派生） |
| `authorAvatar` | String | 评论者头像（服务端派生） |
| `parentCommentId` | String/null | 父评论 ID（用于回复） |
| `isHidden` | Boolean | 是否被隐藏 |
| `isModerated` | Boolean | 是否已审核 |
| `createdAt` | Date | 创建时间 |

### likes 点赞
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | String | 自动生成 |
| `_openid` | String | 用户 OPENID |
| `postId` | String | 帖子 ID |
| `createdAt` | Date | 点赞时间 |

### collections 收藏
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | String | 自动生成 |
| `_openid` | String | 用户 OPENID |
| `postId` | String | 帖子 ID |
| `createdAt` | Date | 收藏时间 |

### notifications 通知
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | String | 自动生成 |
| `_openid` | String | 接收者 OPENID |
| `type` | String | like / comment / reply / system |
| `actorOpenId` | String | 触发者 OPENID |
| `actorName` | String | 触发者昵称（服务端派生） |
| `actorAvatar` | String | 触发者头像（服务端派生） |
| `postId` | String/null | 相关帖子 |
| `commentId` | String/null | 相关评论 |
| `snippet` | String | 内容摘要（≤100 字） |
| `isRead` | Boolean | 是否已读 |
| `createdAt` | Date | 创建时间 |

### reports 举报
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | String | 自动生成 |
| `_openid` | String | 举报者 OPENID |
| `postId` | String | 被举报帖子 |
| `reason` | String | spam / harassment / misinformation / inappropriate / other |
| `detail` | String | 详细说明 |
| `status` | String | pending / reviewed / dismissed |
| `createdAt` | Date | 举报时间 |

### news_articles 新闻文章
| 字段 | 类型 | 说明 |
|------|------|------|
| `_id` | String | 自动生成 |
| `_openid` | String | 发布者 OPENID（管理员） |
| `title` | String | 标题 |
| `content` | String | 正文 |
| `summary` | String | 摘要 |
| `coverImage` | String | 封面图 URL |
| `source` | String | 来源 |
| `category` | String | 分类 |
| `isFeatured` | Boolean | 是否精选 |
| `readCount` | Number | 阅读数 |
| `isPublished` | Boolean | 是否发布 |
| `createdAt` | Date | 创建时间 |
| `updatedAt` | Date | 更新时间 |

### categories 分类（预置数据）
定义在 `config/constants.js` 的 `CATEGORIES` 对象中，无需数据库动态管理。

## 用户角色

| 角色 | 常量 | 权限 |
|------|------|------|
| 普通用户 | `ROLES.USER` | 发帖、评论、点赞、收藏、举报 |
| 管理员 | `ROLES.ADMIN` | 上述全部 + 发布新闻文章、删帖、隐藏帖子、管理举报、封禁用户、设置管理员 |

管理员验证：云函数中查询 `users` 集合 `role === 'admin'`，永远不信任客户端声称的角色。

## 内容分类

| Key | 名称 | 色彩 | 排序 |
|-----|------|------|------|
| `bci-research` | BCI 研究动态 | #2B6CB0 | 1 |
| `epilepsy` | 癫痫交流 | #9F7AEA | 2 |
| `parkinsons` | 帕金森病 | #ED8936 | 3 |
| `stroke` | 中风康复 | #E53E3E | 4 |
| `neural-prosthetics` | 神经假体 | #319795 | 5 |
| `brain-health` | 脑健康综合 | #38A169 | 6 |
| `caregiver` | 护理者互助 | #D69E2E | 7 |

未分类帖子使用 `DEFAULT_CATEGORY`（名称：未分类，色彩：#718096）。

## 编码规范

### 不可变性（最高优先级）
- 禁止直接修改数据对象
- 使用 `Object.assign({}, ...)` 或展开运算符创建新对象后再传给 `setData()`
- 禁止修改数组元素属性，应用 `.map()` 创建新数组
- 所有导出常量使用 `Object.freeze` 深冻结

### 禁止全局变量
- 所有状态必须在 Page data 或 Component data 中管理
- 禁止模块顶层声明可变 `var` 变量
- 只允许 `const` 声明模块级常量

### 文件规范
- 每个文件最多 400 行，接近上限时提取工具函数/behaviors
- 函数最多 50 行
- 嵌套不超过 4 层

### 错误处理
- 每个云函数调用必须有 success 和 fail 处理
- 使用 `utils/error-handler.js` 统一处理错误
- 禁止静默吞掉错误

### 输入校验
- 客户端通过 `utils/validation.js` 校验（7 个纯函数，返回 `{ valid, message }`）
- 云函数中二次校验（永远不信任客户端数据）
- 使用 `sanitizeInput()` 清理用户输入

### 命名规范
- 页面/组件目录：kebab-case（如 `post-detail`）
- JS 变量/函数：camelCase
- 常量：UPPER_SNAKE_CASE
- 数据库字段：camelCase

### 单位规范
- 布局统一使用 rpx
- 禁止使用 px（1px 边框除外）

### 分类管理
- 所有分类定义在 `config/constants.js`
- 禁止在页面文件中硬编码分类名称或颜色

## 安全模式

### 身份验证
- 永远不信任客户端传递的 userId，使用 `cloud.getWXContext().OPENID`
- 所有写操作云函数入口检查 OPENID 非空
- 管理员操作通过 `verifyAdmin(OPENID)` 查数据库确认角色

### 数据派生
- 评论的 authorName/authorAvatar 在 comment-manage 云函数中从 users 集合读取
- 通知的 actorName/actorAvatar 在 notification-send 云函数中从 users 集合读取
- 帖子的作者信息在 post-create 云函数中从 users 集合读取
- 客户端传递的作者信息一律忽略

### 限流
| 操作 | 限制 | 常量 |
|------|------|------|
| 发帖 | 10 次/小时 | `LIMITS.RATE_LIMIT_POSTS_PER_HOUR` |
| 评论 | 60 次/小时 | `LIMITS.RATE_LIMIT_COMMENTS_PER_HOUR` |
| 点赞 | 120 次/小时 | `LIMITS.RATE_LIMIT_LIKES_PER_HOUR` |

### 内容审核
- 发帖和评论自动调用 `content-moderate`（微信 msgSecCheck）
- 失败开放策略：审核 API 异常时放行内容，标记 `uncertain: true`
- 禁止在源码中硬编码密码、token、环境 ID

### 数据安全
- post-query detail 过滤 `isHidden` 帖子
- 评论删除验证所有权（`_openid === OPENID`）
- 通知标记已读验证接收者（`_openid === OPENID`）
- admin-ops deletePost 级联删除评论、点赞、收藏

## 设计 Token

所有设计 Token 在 `config/theme.js` 中定义，CSS 变量在 `app.wxss` 中声明。

### 色彩
| 用途 | 值 | CSS 变量 |
|------|------|----------|
| 主色（医学蓝） | #2B6CB0 | `--color-primary` |
| 辅色（脑科技青） | #319795 | `--color-secondary` |
| 背景色 | #F7FAFC | `--color-bg` |
| 卡片背景 | #FFFFFF | `--color-card-bg` |
| 主文字 | #1A202C | `--color-text-primary` |
| 辅助文字 | #718096 | `--color-text-secondary` |
| 危险色 | #E53E3E | `--color-danger` |
| 成功色 | #38A169 | `--color-success` |
| 警告色 | #D69E2E | `--color-warning` |
| 分割线 | #E2E8F0 | `--color-border` |

### 间距（rpx）
8 / 16 / 24 / 32 / 48 / 64

### 圆角（rpx）
小：8 / 中：16 / 大：24 / 圆形：9999

### 字号（rpx）
小注释：22 / 注释：24 / 正文：28 / 副标题：32 / 标题：36 / 大标题：44

### 阴影
- 卡片：`0 2rpx 8rpx rgba(0, 0, 0, 0.08)`
- 浮起按钮：`0 4rpx 16rpx rgba(43, 108, 176, 0.3)`
- 弹窗：`0 8rpx 32rpx rgba(0, 0, 0, 0.12)`

## 测试规范

### 工具链
- 测试框架：Jest 30+
- 云函数模拟：`cloudfunctions/__mocks__/wx-server-sdk.js`（链式查询构建器 + mock helper）
- 微信 API 模拟：测试文件中全局 mock `wx` 对象
- 覆盖率目标：80%（当前 98%+）

### 测试文件位置
```
miniprogram/__tests__/
  constants.test.js    — 常量完整性、冻结性验证
  theme.test.js        — 主题 Token 验证
  api.test.js          — callFunction 封装 + 10 个便捷方法
  validation.test.js   — 7 个校验函数边界测试
  date.test.js         — 日期格式化（含未来时间守卫）
  error-handler.test.js — 错误处理映射
  auth-guard.test.js   — 鉴权守卫逻辑
  pagination.test.js   — 游标分页纯函数
  post-actions.test.js — 帖子交互纯函数

cloudfunctions/__tests__/
  post-create.test.js  — 发帖校验、限流、审核
  user-auth.test.js    — 登录、注册、更新资料
  admin-ops.test.js    — 管理操作鉴权、级联删除
```

### 运行命令
```bash
npm test                # 运行所有测试
npm run test:coverage   # 运行测试 + 覆盖率报告
```

### 覆盖范围
- `miniprogram/config/**/*.js` — 全覆盖
- `miniprogram/utils/**/*.js` — 全覆盖（排除 admin-article.js）
- `miniprogram/behaviors/**/*.js` — 全覆盖
- 云函数关键路径 — post-create, user-auth, admin-ops

### TDD 工作流
1. 先写测试（RED）
2. 实现代码（GREEN）
3. 重构（REFACTOR）
4. 验证覆盖率 ≥ 80%

## 免责声明

首次打开小程序时通过 `wx.showModal` 弹出免责声明：

> 本论坛仅供信息交流与社区互助，不构成任何医疗建议。如有健康问题，请咨询专业医疗人员。

用户点击"我已了解"后写入 `wx.setStorageSync('disclaimerAccepted', true)`，后续不再弹出。

## 自定义 Tab 栏

- 使用 `"custom": true` 配置，组件在 `custom-tab-bar/`
- 4 个 Tab：动态、资讯、通知、我的
- 中心凸起圆形 + 按钮，通过 `wx.navigateTo` 跳转到发帖页
- 通知 Tab 显示未读计数红点（自动轮询 unreadCount）
- 图标使用 emoji 文本渲染（无外部图片依赖）

## API 封装层

`config/api.js` 提供统一的云函数调用封装：

```js
const { callFunction } = require('./config/api')
// 通用调用
callFunction('cloud-function-name', { action: 'xxx', ...params })
// 10 个便捷方法
api.userAuth(data)        // → user-auth
api.postCreate(data)      // → post-create
api.postQuery(data)       // → post-query
api.postAction(data)      // → post-action
api.commentManage(data)   // → comment-manage
api.contentModerate(data) // → content-moderate
api.notificationSend(data)// → notification-send
api.newsFetch(data)       // → news-fetch
api.adminOps(data)        // → admin-ops
api.readCount(data)       // → read-count
```

所有调用使用 `Object.assign({}, data)` 复制参数（不可变）。错误统一捕获并抛出。
