<template>
  <section class="auth-page">
    <div class="auth-panel">
      <p class="eyebrow">Kanban</p>
      <h1>Đăng nhập</h1>
      <p class="subtitle">Tiếp tục quản lý workspace và dự án của bạn.</p>

      <form class="auth-form" @submit.prevent="handleLogin">
        <label class="field">
          Tên đăng nhập
          <input v-model="username" autocomplete="username" :disabled="auth.loading" />
        </label>

        <label class="field">
          Mật khẩu
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            :disabled="auth.loading"
          />
        </label>

        <button class="btn" type="submit" :disabled="auth.loading || !username || !password">
          {{ auth.loading ? 'Đang đăng nhập...' : 'Đăng nhập' }}
        </button>

        <router-link class="muted-link" to="/forgot-password">Quên mật khẩu?</router-link>

        <p v-if="auth.error" class="error">{{ auth.error }}</p>
      </form>

      <p class="switch-link">
        Chưa có tài khoản?
        <router-link to="/register">Đăng ký</router-link>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const username = ref('')
const password = ref('')

async function handleLogin() {
  auth.error = ''

  try {
    await auth.login({ username: username.value, password: password.value })
    router.push((route.query.redirect as string) ?? '/workspaces')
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
  width: min(430px, 100%);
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
.switch-link,
.muted-link {
  color: var(--muted);
}

.subtitle {
  margin: 8px 0 22px;
}

.auth-form {
  display: grid;
  gap: 16px;
}

.muted-link {
  justify-self: center;
  font-weight: 700;
}

.switch-link {
  margin: 20px 0 0;
  text-align: center;
}

.error {
  margin: 0;
}
</style>
