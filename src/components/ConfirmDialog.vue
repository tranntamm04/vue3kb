<template>
  <Teleport to="body">
    <div v-if="open" class="confirm-backdrop" @click.self="$emit('cancel')">
      <section class="confirm-dialog" role="dialog" aria-modal="true" :aria-labelledby="titleId">
        <header class="confirm-header">
          <span :class="['confirm-icon', { danger }]">!</span>
          <div>
            <h2 :id="titleId">{{ title }}</h2>
            <p>{{ message }}</p>
          </div>
        </header>

        <footer class="confirm-actions">
          <button class="btn secondary" type="button" :disabled="loading" @click="$emit('cancel')">
            {{ cancelLabel }}
          </button>
          <button :class="['btn', { danger }]" type="button" :disabled="loading" @click="$emit('confirm')">
            {{ loading ? loadingLabel : confirmLabel }}
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    loadingLabel?: string
    danger?: boolean
    loading?: boolean
  }>(),
  {
    confirmLabel: 'Xác nhận',
    cancelLabel: 'Hủy',
    loadingLabel: 'Đang xử lý...',
    danger: false,
    loading: false,
  },
)

defineEmits<{
  confirm: []
  cancel: []
}>()

const titleId = `confirm-dialog-${Math.random().toString(36).slice(2)}`
</script>

<style scoped>
.confirm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: grid;
  place-items: center;
  padding: 18px;
  background: rgba(15, 23, 42, 0.28);
}

.confirm-dialog {
  width: min(460px, 100%);
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  box-shadow: var(--shadow-lg);
}

.confirm-header {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 12px;
  padding: 18px;
}

.confirm-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 8px;
  background: var(--surface-soft);
  color: var(--text-strong);
  font-weight: 900;
}

.confirm-icon.danger {
  background: #fee2e2;
  color: var(--danger);
}

.confirm-header h2 {
  margin: 0;
  color: var(--text-strong);
  font-size: 18px;
}

.confirm-header p {
  margin: 6px 0 0;
  color: var(--muted);
  line-height: 1.5;
}

.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 18px 18px;
  border-top: 1px solid var(--border);
}

.btn.danger {
  background: var(--danger);
  color: #fff;
}
</style>
