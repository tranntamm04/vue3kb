<template>
  <section class="auth-page">
    <div class="auth-panel">
      <p class="eyebrow">Khôi phục</p>
      <h1>Quên mật khẩu</h1>
      <p class="subtitle">Nhập email tài khoản, hệ thống sẽ gửi mã OTP để đặt lại mật khẩu.</p>

      <form class="auth-form" @submit.prevent="submit">
        <label class="field">
          Email
          <input v-model="email" type="email" autocomplete="email" :disabled="loading" />
        </label>

        <button class="btn" type="submit" :disabled="loading || !email.trim()">
          {{ loading ? 'Đang gửi...' : 'Gửi mã OTP' }}
        </button>

        <p v-if="message" class="success">{{ message }}</p>
        <p v-if="error" class="error">{{ error }}</p>
      </form>

      <p class="switch-link">
        Đã có mã OTP?
        <router-link to="/reset-password">Đặt lại mật khẩu</router-link>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { authApi } from '@/services/api'

const email = ref('')
const loading = ref(false)
const message = ref('')
const error = ref('')

async function submit() {
  loading.value = true
  message.value = ''
  error.value = ''

  try {
    await authApi.forgotPassword({ email: email.value.trim() })
    message.value = 'Mã OTP đã được gửi đến email của bạn.'
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Không gửi được mã OTP.'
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
  width: min(450px, 100%);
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
