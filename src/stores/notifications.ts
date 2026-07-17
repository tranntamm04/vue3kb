import { defineStore } from 'pinia'
import { notificationApi } from '@/services/api'
import { getToken } from '@/services/session'
import type { Notification } from '@/types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''
const FALLBACK_REFRESH_MS = 60000

export const useNotificationStore = defineStore('notifications', {
  state: () => ({
    notifications: [] as Notification[],
    loading: false as boolean,
    socket: null as WebSocket | null,
    fallbackTimer: null as number | null,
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
      try {
        this.notifications = await notificationApi.getNotifications()
      } catch (error) {
        // Background refresh stays silent so the navbar does not flash errors.
      }
    },

    connectRealtime() {
      if (this.socket || !getToken()) return

      this.loadNotifications()
      this.startFallbackRefresh()

      try {
        const socket = new WebSocket(buildNotificationSocketUrl())
        this.socket = socket

        socket.onmessage = (event) => {
          const notification = JSON.parse(event.data) as Notification
          this.upsertNotification(notification)
        }

        socket.onclose = () => {
          if (this.socket === socket) {
            this.socket = null
          }
        }

        socket.onerror = () => {
          socket.close()
        }
      } catch (error) {
        this.socket = null
      }
    },

    disconnectRealtime() {
      if (this.socket) {
        this.socket.close()
        this.socket = null
      }

      if (this.fallbackTimer) {
        clearInterval(this.fallbackTimer)
        this.fallbackTimer = null
      }
    },

    startFallbackRefresh() {
      if (this.fallbackTimer) return
      this.fallbackTimer = window.setInterval(() => {
        this.refreshNotifications()
      }, FALLBACK_REFRESH_MS)
    },

    upsertNotification(notification: Notification) {
      const existingIndex = this.notifications.findIndex((item) => item.id === notification.id)
      if (existingIndex >= 0) {
        this.notifications.splice(existingIndex, 1, notification)
        return
      }

      this.notifications.unshift(notification)
    },

    async markAsRead(notificationId: number) {
      await notificationApi.markAsRead(notificationId)
      const notification = this.notifications.find((item) => item.id === notificationId)
      if (notification) {
        notification.isRead = true
      }
    },

    clear() {
      this.disconnectRealtime()
      this.notifications = []
    },
  },
})

function buildNotificationSocketUrl() {
  const token = getToken()
  const base = API_BASE_URL || window.location.origin
  const url = new URL('/ws/notifications', base)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  url.searchParams.set('token', token ?? '')
  return url.toString()
}
