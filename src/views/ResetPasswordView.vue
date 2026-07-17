<template>
  <section class="auth-page">
    <div class="auth-panel">
      <p class="eyebrow">Bảo mật</p>
      <h1>Đặt lại mật khẩu</h1>
      <p class="subtitle">Dùng OTP trong email để tạo mật khẩu mới.</p>

      <form class="auth-form" @submit.prevent="submit">
        <label class="field">
          Email
          <input v-model="email" type="email" autocomplete="email" :disabled="loading" />
        </label>

        <label class="field">
          OTP
          <input v-model="otp" inputmode="numeric" maxlength="6" :disabled="loading" />
        </label>

        <label class="field">
          Mật khẩu mới
          <input v-model="newPassword" type="password" autocomplete="new-password" :disabled="loading" />
        </label>

        <button class="btn" type="submit" :disabled="loading || !canSubmit">
          {{ loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu' }}
        </button>

        <p v-if="message" class="success">{{ message }}</p>
        <p v-if="error" class="error">{{ error }}</p>
      </form>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/services/api'

const router = useRouter()
const email = ref('')
const otp = ref('')
const newPassword = ref('')
const loading = ref(false)
const message = ref('')
const error = ref('')

const canSubmit = computed(
  () => email.value.trim() && otp.value.trim().length === 6 && newPassword.value.length >= 8,
)

async function submit() {
  loading.value = true
  message.value = ''
  error.value = ''

  try {
    await authApi.resetPassword({
      email: email.value.trim(),
      otp: otp.value.trim(),
      newPassword: newPassword.value,
    })
    message.value = 'Mật khẩu đã được cập nhật.'
    window.setTimeout(() => router.push('/login'), 800)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Không cập nhật được mật khẩu.'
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

.subtitle {
  margin: 8px 0 22px;
  color: var(--muted);
}

.auth-form {
  display: grid;
  gap: 16px;
}

.success,
.error {
  margin: 0;
}
</style>
