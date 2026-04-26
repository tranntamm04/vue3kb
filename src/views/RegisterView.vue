<template>
  <section class="auth-page">
    <div class="auth-card">
      <h2>Đăng ký</h2>

      <form @submit.prevent="handleRegister">
        <label>
          Tên đăng nhập
          <input v-model="username" autocomplete="username" :disabled="loading" />
        </label>

        <label>
          Email
          <input type="email" v-model="email" autocomplete="email" :disabled="loading" />
        </label>

        <label>
          Mật khẩu
          <input type="password" v-model="password" autocomplete="new-password" :disabled="loading" />
        </label>

        <button type="submit" class="button" :disabled="loading">
          <span v-if="loading">Đang xử lý...</span>
          <span v-else>Đăng ký</span>
        </button>

        <p class="success" v-if="successMessage">{{ successMessage }}</p>
        <p class="error" v-else-if="auth.error">{{ auth.error }}</p>

        <p class="auth-footer">
          Đã có tài khoản?
          <router-link to="/login">Đăng nhập</router-link>
        </p>
      </form>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const username = ref('')
const email = ref('')
const password = ref('')

const successMessage = ref('')
const loading = ref(false)

async function handleRegister() {
  auth.error = ''
  successMessage.value = ''
  loading.value = true

  try {
    await auth.register({
      username: username.value,
      email: email.value,
      password: password.value,
    })
    
    successMessage.value = 'Đăng ký thành công!'

    setTimeout(() => {
      router.push('/login')
    }, 1000)

  } catch (error: any) {
    const message = error.message || ''

    if (message.includes('USERNAME_EXISTS')) {
      auth.error = 'Tên đăng nhập đã tồn tại'
    } else if (message.includes('EMAIL_EXISTS')) {
      auth.error = 'Email đã tồn tại'
    } else {
      auth.error = 'Có lỗi xảy ra, vui lòng thử lại'
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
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
  background: #16a34a;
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
