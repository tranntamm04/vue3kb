<template>
  <div class="nav-bar">
    <div class="nav-left">
      <router-link to="/workspaces" class="nav-link">Workspaces</router-link>
      <router-link to="/workspaces" class="nav-link">Dự án</router-link>
    </div>

    <div class="nav-right" v-if="auth.isAuthenticated">
      <span>Xin chào, {{ auth.username }}</span>
      <button type="button" class="button button-secondary" @click="logout">
        Đăng xuất
      </button>
    </div>
  </div>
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
.nav-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  width: 100%;
}

.nav-left {
  display: flex;
  gap: 0.8rem;
  flex-wrap: wrap;
}

.nav-link {
  color: #cbd5e1;
  text-decoration: none;
  font-weight: 600;
}

.nav-link:hover {
  color: white;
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
