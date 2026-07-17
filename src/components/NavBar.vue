<template>
  <header class="site-header">
    <router-link class="brand" to="/workspaces" aria-label="Kanban Home">
      <span class="brand-mark">K</span>
      <span>Kanban</span>
    </router-link>

    <div v-if="auth.isAuthenticated" class="nav-right">
      <div ref="notificationWrap" class="notification-wrap">
        <button
          class="icon-btn notification-button"
          :class="{ unread: notifications.unreadCount > 0 }"
          type="button"
          title="Thông báo"
          @click="toggleNotifications"
        >
          N
          <span v-if="notifications.unreadCount > 0" class="badge">
            {{ notifications.unreadCount }}
          </span>
        </button>

        <div v-if="showNotifications" class="notification-panel">
          <div class="notification-panel-header">
            <strong>Thông báo</strong>
            <button class="icon-btn" type="button" title="Đóng" @click="showNotifications = false">
              x
            </button>
          </div>

          <div v-if="notifications.loading" class="notification-state">
            <div class="spinner" />
            <span>Đang tải thông báo...</span>
          </div>

          <div v-else-if="notifications.notifications.length === 0" class="notification-state">
            Chưa có thông báo mới
          </div>

          <div v-else class="notification-list">
            <article
              v-for="notification in notifications.notifications"
              :key="notification.id"
              :class="['notification-item', { unread: !notification.isRead }]"
              role="button"
              tabindex="0"
              @click="readNotification(notification.id)"
              @keydown.enter.prevent="readNotification(notification.id)"
              @keydown.space.prevent="readNotification(notification.id)"
            >
              <p>{{ notification.message }}</p>
              <div class="notification-meta">
                <span>{{ formatDate(notification.createdAt) }}</span>
                <div class="notification-actions">
                  <button
                    v-if="notification.workspaceId"
                    type="button"
                    class="mark-read"
                    @click.stop="openWorkspace(notification.workspaceId, notification.id)"
                  >
                    Mở workspace
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>

      <span class="username">{{ auth.username }}</span>
      <button type="button" class="btn secondary" @click="logout">Đăng xuất</button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notifications'

const auth = useAuthStore()
const router = useRouter()
const notifications = useNotificationStore()
const showNotifications = ref(false)
const notificationWrap = ref<HTMLElement | null>(null)

onMounted(() => {
  document.addEventListener('pointerdown', closeNotificationsOnOutsideClick)

  if (auth.isAuthenticated) {
    notifications.connectRealtime()
  }
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', closeNotificationsOnOutsideClick)
  notifications.disconnectRealtime()
})

watch(
  () => auth.isAuthenticated,
  (isAuthenticated) => {
    if (isAuthenticated) {
      notifications.connectRealtime()
      return
    }

    notifications.clear()
    showNotifications.value = false
  },
)

function logout() {
  auth.clearSession()
  notifications.clear()
  router.push('/login')
}

function toggleNotifications() {
  showNotifications.value = !showNotifications.value
}

function closeNotificationsOnOutsideClick(event: PointerEvent) {
  if (!showNotifications.value) return

  const target = event.target
  if (target instanceof Node && notificationWrap.value?.contains(target)) return

  showNotifications.value = false
}

async function readNotification(notificationId: number) {
  const notification = notifications.notifications.find((item) => item.id === notificationId)
  if (!notification || notification.isRead) return

  await notifications.markAsRead(notificationId)
}

async function openWorkspace(workspaceId: number, notificationId: number) {
  await readNotification(notificationId)
  showNotifications.value = false
  router.push({ path: '/workspaces', query: { workspaceId: String(workspaceId) } })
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
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 58px;
  padding: 0 22px;
  border-bottom: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(10px);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--text-strong);
  font-weight: 800;
  letter-spacing: 0;
}

.brand:hover {
  text-decoration: none;
}

.brand-mark {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--accent);
  color: #fff;
}

.nav-right {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
}

.notification-wrap {
  position: relative;
}

.notification-button {
  position: relative;
  font-weight: 800;
}

.notification-button.unread {
  border-color: var(--accent);
  color: var(--accent);
}

.badge {
  position: absolute;
  top: -5px;
  right: -5px;
  display: inline-grid;
  min-width: 18px;
  height: 18px;
  place-items: center;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--danger);
  color: #fff;
  font-size: 11px;
}

.notification-panel {
  position: absolute;
  top: 44px;
  right: 0;
  width: min(420px, calc(100vw - 28px));
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  box-shadow: var(--shadow-lg);
}

.notification-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
}

.notification-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 120px;
  padding: 18px;
  color: var(--muted);
}

.notification-state .spinner {
  width: 22px;
  height: 22px;
}

.notification-list {
  max-height: 340px;
  overflow: auto;
}

.notification-item {
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
  cursor: pointer;
}

.notification-item:last-child {
  border-bottom: 0;
}

.notification-item:hover,
.notification-item:focus-visible {
  background: var(--surface-soft);
  outline: none;
}

.notification-item.unread {
  background: #eff6ff;
}

.notification-item.unread:hover,
.notification-item.unread:focus-visible {
  background: #dbeafe;
}

.notification-item p {
  margin: 0 0 10px;
  color: var(--text);
  line-height: 1.45;
}

.notification-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--muted);
  font-size: 12px;
}

.notification-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.mark-read {
  border: 0;
  background: transparent;
  color: var(--accent);
  font-weight: 700;
}

.username {
  max-width: 180px;
  overflow: hidden;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 640px) {
  .site-header {
    padding: 0 12px;
  }

  .username {
    display: none;
  }
}
</style>
