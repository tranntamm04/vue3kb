<template>
  <section class="auth-page">
    <div class="auth-panel">
      <p class="eyebrow">Lời mời</p>
      <h1>Tham gia workspace</h1>
      <p class="subtitle">Xác nhận lời mời để workspace xuất hiện trong tài khoản của bạn.</p>

      <button class="btn" type="button" :disabled="loading || !token" @click="acceptInvite">
        {{ loading ? 'Đang xác nhận...' : 'Chấp nhận lời mời' }}
      </button>

      <p v-if="message" class="success">{{ message }}</p>
      <p v-if="error" class="error">{{ error }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authApi } from '@/services/api'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const message = ref('')
const error = ref('')
const token = computed(() => String(route.query.token ?? ''))

async function acceptInvite() {
  if (!token.value) {
    error.value = 'Thiếu mã lời mời.'
    return
  }

  loading.value = true
  message.value = ''
  error.value = ''

  try {
    await authApi.acceptInvite(token.value)
    message.value = 'Bạn đã tham gia workspace.'
    window.setTimeout(() => router.push('/workspaces'), 800)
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
  min-height: calc(100vh - 58px);
  padding: 24px;
}

.auth-panel {
  display: grid;
  gap: 16px;
  width: min(450px, 100%);
  padding: 28px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  box-shadow: var(--shadow-md);
}

.eyebrow {
  margin: 0;
  color: var(--accent);
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: var(--text-strong);
  font-size: 28px;
}

.subtitle,
.success,
.error {
  margin: 0;
}

.subtitle {
  color: var(--muted);
}
</style>
