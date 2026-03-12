/**
 * image-uploader 图片上传器组件
 * 图片网格 + 添加按钮 + 删除按钮
 */
const { LIMITS } = require('../../config/constants')

Component({
  properties: {
    images: {
      type: Array,
      value: []
    },
    maxCount: {
      type: Number,
      value: LIMITS.IMAGE_MAX_COUNT
    }
  },

  data: {
    canAdd: true
  },

  observers: {
    'images, maxCount': function observeImagesCount(images, maxCount) {
      this.setData({
        canAdd: (images || []).length < maxCount
      })
    }
  },

  methods: {
    onAdd() {
      if (!this.data.canAdd) return
      this.triggerEvent('add')
    },

    onRemove(e) {
      const { index } = e.currentTarget.dataset
      this.triggerEvent('remove', { index })
    },

    onPreview(e) {
      const { url } = e.currentTarget.dataset
      wx.previewImage({
        current: url,
        urls: this.properties.images
      })
    }
  }
})
