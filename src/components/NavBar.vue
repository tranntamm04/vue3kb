<template>
  <header class="site-header">
    <div class="brand">
      <h1>Kanban Manager</h1>
    </div>

    <div class="nav-right" v-if="auth.isAuthenticated">
      <span>Xin chào, {{ auth.username }}</span>
      <button type="button" class="button button-secondary" @click="logout">Đăng xuất</button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

function logout() {
  auth.clearSession()
  router.push('/login')
}
</script>

<style scoped>
.site-header {
  background: #0f172a;
  color: #f8fafc;
  padding: 1.1rem 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand h1 {
  margin: 0;
  font-size: 1.4rem;
}

.nav-right {
  display: flex;
  gap: 0.9rem;
  align-items: center;
  color: #cbd5e1;
}

.button-secondary {
  border: 1px solid rgba(148, 163, 184, 0.9);
  background: transparent;
  color: #cbd5e1;
  padding: 0.5rem 0.9rem;
  border-radius: 0.65rem;
  cursor: pointer;
}

.button-secondary:hover {
  background: rgba(255, 255, 255, 0.05);
}
</style>
