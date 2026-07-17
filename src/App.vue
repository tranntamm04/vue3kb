<template>
  <div id="app">
    <NavBar />

    <main class="page-shell">
      <router-view />
    </main>

    <AppLoader />
  </div>
</template>

<script setup lang="ts">
import AppLoader from '@/components/AppLoader.vue'
import NavBar from '@/components/NavBar.vue'
</script>

<style scoped>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.page-shell {
  flex: 1;
  min-height: 0;
  width: 100%;
}
</style>
