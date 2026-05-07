<template>
  <section class="auth-page">
    <div class="auth-card">
      <h2>Đặt lại mật khẩu</h2>

      <p class="subtitle">
        Nhập mã OTP được gửi tới email của bạn.
      </p>

      <form @submit.prevent="handleResetPassword">
        <label>
          Email
          <input
            type="email"
            v-model="email"
            autocomplete="email"
            disabled
          />
        </label>

        <label>
          OTP
          <input
            ref="otpInput"
            type="text"
            v-model="otp"
            autocomplete="one-time-code"
            placeholder="Nhập mã OTP"
          />
        </label>

        <label>
          Mật khẩu mới
          <input
            type="password"
            v-model="newPassword"
            autocomplete="new-password"
          />
        </label>

        <button type="submit" class="button" :disabled="loading">
          <span v-if="loading">Đang đặt lại...</span>
          <span v-else>Xác nhận</span>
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
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authApi } from '@/services/api'

const route = useRoute()
const router = useRouter()

const email = ref('')
const otp = ref('')
const newPassword = ref('')
const successMessage = ref('')
const error = ref('')
const loading = ref(false)

onMounted(() => {
  const queryEmail = route.query.email

  if (typeof queryEmail === 'string') {
    email.value = queryEmail
  }
})

async function handleResetPassword() {
  error.value = ''
  successMessage.value = ''

  if (!otp.value.trim()) {
    error.value = 'Vui lòng nhập OTP.'
    return
  }

  if (newPassword.value.length < 3) {
    error.value = 'Mật khẩu phải có ít nhất 3 ký tự.'
    return
  }

  loading.value = true

  try {
    await authApi.resetPassword({
      email: email.value.trim(),
      otp: otp.value.trim(),
      newPassword: newPassword.value,
    })

    successMessage.value =
      'Đặt lại mật khẩu thành công. Đang chuyển tới đăng nhập...'

    setTimeout(() => {
      router.push('/login')
    }, 1500)
  } catch (err: any) {
    error.value =
      err?.response?.data?.message ||
      err?.message ||
      'Không thể đặt lại mật khẩu.'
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
  width: min(460px, 100%);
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

input:disabled {
  opacity: 0.7;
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
