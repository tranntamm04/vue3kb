<template>
  <div id="app">
    <header class="site-header">
      <div class="brand">
        <h1>Kanban Manager</h1>
        <span>Quản lý công việc, dự án, và tiến độ trong một bảng Kanban.</span>
      </div>
      <nav-bar />
    </header>

    <main class="page-shell">
      <router-view />
    </main>

    <footer class="site-footer">
      <span>© 2026 Kanban Manager. Backend Spring Boot ở /works, frontend Vue 3 ở /vue3works.</span>
    </footer>
  </div>
</template>

<script setup lang="ts">
import NavBar from '@/components/NavBar.vue'
</script>

<style scoped>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.site-header {
  background: #0f172a;
  color: #f8fafc;
  padding: 1.1rem 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.brand h1 {
  margin: 0;
  font-size: 1.4rem;
}

.brand span {
  display: block;
  color: #94a3b8;
  margin-top: 0.35rem;
  font-size: 0.95rem;
}

.page-shell {
  flex: 1;
  padding: 1.5rem;
  max-width: 1300px;
  width: 100%;
  margin: 0 auto;
}

.site-footer {
  text-align: center;
  padding: 1rem;
  color: #64748b;
  background: #020617;
  font-size: 0.95rem;
}
</style>
