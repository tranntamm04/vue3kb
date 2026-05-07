<template>
  <section class="auth-page">
    <div class="auth-card">
      <h2>Chấp nhận lời mời</h2>
      <p class="description">Sử dụng liên kết lời mời để gia nhập workspace của bạn.</p>

      <button class="button" @click="acceptInvite" :disabled="loading || !inviteToken">
        <span v-if="loading">Đang xử lý...</span>
        <span v-else>Chấp nhận lời mời</span>
      </button>

      <p class="success" v-if="successMessage">{{ successMessage }}</p>
      <p class="error" v-else-if="error">{{ error }}</p>

      <p class="auth-footer">
        <router-link to="/workspaces">Quay về danh sách workspace</router-link>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authApi } from '@/services/api'
import { useNotificationStore } from '@/stores/notifications'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const error = ref('')
const successMessage = ref('')
const notifications = useNotificationStore()

const inviteToken = computed(() => {
  const token = route.query.token
  return typeof token === 'string' ? token : ''
})

async function acceptInvite() {
  error.value = ''
  successMessage.value = ''

  if (!inviteToken.value) {
    error.value = 'Liên kết lời mời không hợp lệ.'
    return
  }

  loading.value = true

  try {
    await authApi.acceptInvite(inviteToken.value)
    successMessage.value = 'Bạn đã tham gia workspace thành công.'
    // Refresh notifications để cập nhật
    await notifications.refreshNotifications()
    setTimeout(() => router.push('/workspaces'), 1200)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Không thể chấp nhận lời mời.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  display: grid;
  place-items: center;
  min-height: 70vh;
}

.auth-card {
  width: min(460px, 100%);
  background: #111827;
  border: 1px solid #334155;
  border-radius: 1rem;
  padding: 2rem;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.25);
}

.auth-card h2 {
  margin-bottom: 0.75rem;
}

.description {
  color: #cbd5e1;
  margin-bottom: 1.5rem;
}

.button {
  width: 100%;
  padding: 0.95rem;
  border: none;
  border-radius: 0.85rem;
  background: #2563eb;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

.auth-footer {
  margin-top: 1.5rem;
}

.success {
  color: #4ade80;
  margin-top: 1rem;
}

.error {
  color: #f87171;
  margin-top: 1rem;
}

.button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
