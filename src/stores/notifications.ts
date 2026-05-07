import { defineStore } from 'pinia'
import { notificationApi } from '@/services/api'
import type { Notification } from '@/types'

export const useNotificationStore = defineStore('notifications', {
  state: () => ({
    notifications: [] as Notification[],
    loading: false as boolean,
  }),

  getters: {
    unreadCount: (state) => state.notifications.filter((notification) => !notification.isRead).length,
  },

  actions: {
    async loadNotifications() {
      this.loading = true
      try {
        this.notifications = await notificationApi.getNotifications()
      } catch (error) {
        this.notifications = []
      } finally {
        this.loading = false
      }
    },

    async refreshNotifications() {
      // Load without setting loading state for background refresh
      try {
        this.notifications = await notificationApi.getNotifications()
      } catch (error) {
        // Silent fail for background refresh
      }
    },

    async markAsRead(notificationId: number) {
      await notificationApi.markAsRead(notificationId)
      const notification = this.notifications.find((item) => item.id === notificationId)
      if (notification) {
        notification.isRead = true
      }
    },
  },
})
