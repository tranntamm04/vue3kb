<template>
  <section class="auth-page">
    <div class="auth-card">
      <h2>Đăng nhập</h2>
      <form @submit.prevent="handleLogin">
        <label>
          Tên đăng nhập
          <input v-model="username" autocomplete="username" />
        </label>

        <label>
          Mật khẩu
          <input type="password" v-model="password" autocomplete="current-password" />
        </label>

        <button type="submit" class="button">Đăng nhập</button>
        <div class="auth-links">
          <router-link to="/forgot-password">Quên mật khẩu?</router-link>
        </div>

        <p class="auth-footer">
          Chưa có tài khoản?
          <router-link to="/register">Đăng ký ngay</router-link>
        </p>

        <p class="error" v-if="auth.error">{{ auth.error }}</p>
      </form>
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
  } catch (error) {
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
  width: min(420px, 100%);
  background: #111827;
  border: 1px solid #334155;
  border-radius: 1rem;
  padding: 2rem;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.25);
}

.auth-card h2 {
  margin-bottom: 1.5rem;
}

label {
  display: block;
  margin-bottom: 1rem;
  color: #cbd5e1;
}

input {
  width: 100%;
  border: 1px solid #334155;
  background: #0f172a;
  color: #e2e8f0;
  padding: 0.85rem 1rem;
  margin-top: 0.45rem;
  border-radius: 0.75rem;
}

.button {
  width: 100%;
  margin-top: 1rem;
  padding: 0.95rem;
  border: none;
  border-radius: 0.85rem;
  background: #2563eb;
  color: white;
  font-weight: 700;
  cursor: pointer;
}

.auth-footer {
  margin-top: 1rem;
  color: #94a3b8;
}

.error {
  color: #f87171;
  margin-top: 1rem;
}
</style>
