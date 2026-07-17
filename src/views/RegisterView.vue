<template>
  <section class="auth-page">
    <div class="auth-panel">
      <p class="eyebrow">Kanban</p>
      <h1>Đăng ký</h1>
      <p class="subtitle">Tạo tài khoản để bắt đầu quản lý công việc theo workspace.</p>

      <form class="auth-form" @submit.prevent="handleRegister">
        <label class="field">
          Tên đăng nhập
          <input v-model="username" autocomplete="username" :disabled="auth.loading" />
        </label>

        <label class="field">
          Email
          <input v-model="email" type="email" autocomplete="email" :disabled="auth.loading" />
        </label>

        <label class="field">
          Mật khẩu
          <input
            v-model="password"
            type="password"
            autocomplete="new-password"
            :disabled="auth.loading"
          />
        </label>

        <button class="btn" type="submit" :disabled="auth.loading || !canSubmit">
          {{ auth.loading ? 'Đang xử lý...' : 'Đăng ký' }}
        </button>

        <p v-if="successMessage" class="success">{{ successMessage }}</p>
        <p v-else-if="auth.error" class="error">{{ auth.error }}</p>
      </form>

      <p class="switch-link">
        Đã có tài khoản?
        <router-link to="/login">Đăng nhập</router-link>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const username = ref('')
const email = ref('')
const password = ref('')
const successMessage = ref('')

const canSubmit = computed(() => username.value.trim() && email.value.trim() && password.value.length >= 8)

async function handleRegister() {
  auth.error = ''
  successMessage.value = ''

  try {
    await auth.register({ username: username.value, email: email.value, password: password.value })
    successMessage.value = 'Đăng ký thành công. Đang chuyển sang đăng nhập...'
    window.setTimeout(() => router.push('/login'), 800)
  } catch {
    // Error is already stored in auth store.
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
  width: min(460px, 100%);
  padding: 28px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  box-shadow: var(--shadow-md);
}

.eyebrow {
  margin: 0 0 8px;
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
.switch-link {
  color: var(--muted);
}

.subtitle {
  margin: 8px 0 22px;
}

.auth-form {
  display: grid;
  gap: 16px;
}

.switch-link {
  margin: 20px 0 0;
  text-align: center;
}

.success,
.error {
  margin: 0;
}
</style>
