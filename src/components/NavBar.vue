<template>
  <header class="site-header">
    <div class="brand">
      <h1>Kanban Manager</h1>
    </div>

    <div class="nav-right" v-if="auth.isAuthenticated">
      <button class="notification-button" :class="{ 'has-unread': notifications.unreadCount > 0 }" @click="toggleNotifications" type="button">
        <span class="bell">🔔</span>
        <span v-if="notifications.unreadCount > 0" class="badge">{{ notifications.unreadCount }}</span>
      </button>
      <div class="notification-panel" v-if="showNotifications">
        <div class="notification-panel-header">
          <span>Thông báo</span>
          <button type="button" class="close-button" @click="showNotifications = false">×</button>
        </div>
        <div v-if="notifications.loading" class="notification-loading">Đang tải...</div>
        <div v-else-if="notifications.notifications.length === 0" class="notification-empty">
          Chưa có thông báo mới
        </div>
        <div class="notification-list">
          <div
            v-for="notification in notifications.notifications"
            :key="notification.id"
            :class="['notification-item', { unread: !notification.isRead }]"
          >
            <p>{{ notification.message }}</p>
            <div class="notification-meta">
              <span>{{ formatDate(notification.createdAt) }}</span>
              <button
                v-if="!notification.isRead"
                class="mark-read"
                type="button"
                @click="markRead(notification.id)"
              >
                Đã đọc
              </button>
            </div>
          </div>
        </div>
      </div>

      <span>Xin chào, {{ auth.username }}</span>
      <button type="button" class="button button-secondary" @click="logout">Đăng xuất</button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notifications'

const auth = useAuthStore()
const router = useRouter()
const showNotifications = ref(false)
const notifications = useNotificationStore()
let notificationInterval: number | null = null

onMounted(async () => {
  if (auth.isAuthenticated) {
    await notifications.loadNotifications()
    // Polling mỗi 30 giây để load notifications mới
    notificationInterval = window.setInterval(async () => {
      await notifications.loadNotifications()
    }, 30000)
  }
})

onUnmounted(() => {
  if (notificationInterval) {
    clearInterval(notificationInterval)
  }
})

function logout() {
  auth.clearSession()
  router.push('/login')
}

function toggleNotifications() {
  showNotifications.value = !showNotifications.value
}

async function markRead(notificationId: number) {
  await notifications.markAsRead(notificationId)
}

function formatDate(input: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(input))
}
</script>

<style scoped>
.site-header {
  background: #0f172a;
  color: #f8fafc;
  padding: 1.1rem 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
}

.brand h1 {
  margin: 0;
  font-size: 1.4rem;
}

.nav-right {
  display: flex;
  gap: 0.9rem;
  align-items: center;
  color: #cbd5e1;
  position: relative;
}

.notification-button {
  background: transparent;
  border: 1px solid rgba(148, 163, 184, 0.6);
  color: #cbd5e1;
  padding: 0.7rem 0.9rem;
  border-radius: 0.75rem;
  cursor: pointer;
  position: relative;
  transition: all 0.2s ease;
}

.notification-button:hover {
  background: rgba(148, 163, 184, 0.1);
  border-color: #60a5fa;
}

.notification-button.has-unread {
  animation: notificationPulse 2s infinite;
}

.bell {
  font-size: 1rem;
}

.badge {
  position: absolute;
  top: 4px;
  right: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  background: #ef4444;
  border-radius: 999px;
  font-size: 11px;
  color: white;
}

.notification-panel {
  position: absolute;
  right: 0;
  top: 64px;
  width: min(360px, calc(100vw - 40px));
  background: #0f172a;
  border: 1px solid #1c2333;
  border-radius: 16px;
  box-shadow: 0 20px 68px rgba(0, 0, 0, 0.35);
  z-index: 20;
  overflow: hidden;
}

.notification-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid #1c2333;
  font-weight: 600;
}

.close-button {
  background: transparent;
  border: none;
  color: #cbd5e1;
  font-size: 18px;
  cursor: pointer;
}

.notification-loading,
.notification-empty {
  padding: 16px;
  color: #94a3b8;
}

.notification-list {
  max-height: 280px;
  overflow-y: auto;
}

.notification-item {
  padding: 14px 16px;
  border-bottom: 1px solid #1c2333;
}

.notification-item.unread {
  background: rgba(37, 99, 235, 0.08);
}

.notification-item p {
  margin: 0 0 8px 0;
  color: #e2e8f0;
  font-size: 14px;
}

.notification-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: #94a3b8;
}

.mark-read {
  background: transparent;
  border: none;
  color: #60a5fa;
  cursor: pointer;
}

.button-secondary {
  border: 1px solid rgba(148, 163, 184, 0.9);
  background: transparent;
  color: #cbd5e1;
  padding: 0.5rem 0.9rem;
  border-radius: 0.65rem;
  cursor: pointer;
}

.button-secondary:hover {
  background: rgba(255, 255, 255, 0.05);
}

@keyframes notificationPulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4);
  }
  50% {
    transform: scale(1.05);
    box-shadow: 0 0 0 8px rgba(239, 68, 68, 0);
  }
}
</style>
