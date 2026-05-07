<template>
  <section class="auth-page">
    <div class="auth-card">
      <h2>Quên mật khẩu</h2>

      <p class="subtitle">
        Nhập email của bạn để nhận mã OTP đặt lại mật khẩu.
      </p>

      <form @submit.prevent="handleForgotPassword">
        <label>
          Email
          <input
            type="email"
            v-model="email"
            autocomplete="email"
            placeholder="example@email.com"
          />
        </label>

        <button type="submit" class="button" :disabled="loading">
          <span v-if="loading">Đang gửi OTP...</span>
          <span v-else>Tiếp tục</span>
        </button>

        <p class="success" v-if="successMessage">
          {{ successMessage }}
        </p>

        <p class="error" v-else-if="error">
          {{ error }}
        </p>

        <p class="auth-footer">
          Quay về
          <router-link to="/login">Đăng nhập</router-link>
        </p>
      </form>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/services/api'

const router = useRouter()

const email = ref('')
const successMessage = ref('')
const error = ref('')
const loading = ref(false)

async function handleForgotPassword() {
  error.value = ''
  successMessage.value = ''

  const trimmedEmail = email.value.trim()

  if (!trimmedEmail) {
    error.value = 'Vui lòng nhập email.'
    return
  }

  loading.value = true

  try {
    await authApi.forgotPassword({
      email: trimmedEmail,
    })

    successMessage.value =
      'OTP đã được gửi. Đang chuyển sang trang đặt lại mật khẩu...'

    setTimeout(() => {
      router.push({
        path: '/reset-password',
        query: {
          email: trimmedEmail,
        },
      })
    }, 1200)
  } catch (err: any) {
    error.value =
      err?.response?.data?.message ||
      err?.message ||
      'Không gửi được yêu cầu.'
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
  padding: 1rem;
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
  margin-bottom: 0.5rem;
}

.subtitle {
  color: #94a3b8;
  margin-bottom: 1.5rem;
  line-height: 1.5;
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
  outline: none;
}

input:focus {
  border-color: #2563eb;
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
  transition: 0.2s;
}

.button:hover:not(:disabled) {
  opacity: 0.9;
}

.button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.auth-footer {
  margin-top: 1rem;
  color: #94a3b8;
}

.success {
  color: #4ade80;
  margin-top: 1rem;
}

.error {
  color: #f87171;
  margin-top: 1rem;
}
</style>
