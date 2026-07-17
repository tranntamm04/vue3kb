<template>
  <Transition name="fade">
    <div v-if="ui.isLoading" class="app-loader" role="status" aria-live="polite">
      <div class="loader-panel">
        <div class="loader-mark">
          <span />
          <span />
          <span />
        </div>
        <p>{{ ui.loadingLabel }}</p>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
</script>

<style scoped>
.app-loader {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: grid;
  place-items: center;
  background: rgba(8, 13, 23, 0.45);
  backdrop-filter: blur(6px);
}

.loader-panel {
  min-width: 220px;
  padding: 22px 24px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  box-shadow: var(--shadow-lg);
  text-align: center;
}

.loader-mark {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-bottom: 12px;
}

.loader-mark span {
  width: 8px;
  height: 28px;
  border-radius: 999px;
  background: var(--accent);
  animation: loaderPulse 0.75s ease-in-out infinite;
}

.loader-mark span:nth-child(2) {
  animation-delay: 0.1s;
}

.loader-mark span:nth-child(3) {
  animation-delay: 0.2s;
}

.loader-panel p {
  margin: 0;
  color: var(--muted);
  font-size: 14px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@keyframes loaderPulse {
  0%,
  100% {
    transform: scaleY(0.45);
    opacity: 0.55;
  }
  50% {
    transform: scaleY(1);
    opacity: 1;
  }
}
</style>
