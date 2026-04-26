<template>
  <section class="board-page">
    <div class="board-header">
      <div>
        <h2>{{ board.selectedProject?.name || 'Bảng Kanban' }}</h2>
        <p>Workspace ID: {{ board.selectedProject?.workspaceId }} • Project ID: {{ projectId }}</p>
      </div>

      <form class="board-actions" @submit.prevent="createColumn">
        <input v-model="newColumnName" placeholder="Thêm cột mới" />
        <button type="submit" class="button button-primary">Tạo cột</button>
      </form>
    </div>

    <div v-if="board.error" class="error">{{ board.error }}</div>

    <div class="board-columns" v-if="board.columns.length">
      <div
        v-for="column in board.columns"
        :key="column.id"
        class="board-column"
      >
        <div class="column-header">
          <div>
            <h3>{{ column.name }}</h3>
            <span>{{ board.tasksByColumn[column.id]?.length ?? 0 }} task</span>
          </div>

          <div class="column-actions">
            <button type="button" class="icon-button" @click="deleteColumn(column.id)">×</button>
          </div>
        </div>

        <div class="task-list">
          <article
            v-for="task in board.tasksByColumn[column.id] ?? []"
            :key="task.id"
            class="task-card"
          >
            <div class="task-title">{{ task.title }}</div>
            <p class="task-description">{{ task.description || 'Không có mô tả.' }}</p>
            <div class="task-meta">
              <span>{{ task.status }}</span>
              <span v-if="task.dueDate">Hạn: {{ formatDate(task.dueDate) }}</span>
            </div>
            <div class="task-actions">
              <button
                type="button"
                class="small-button"
                @click="moveTask(task, column.id, -1)"
                :disabled="isFirstColumn(column.id)"
              >‹</button>
              <button
                type="button"
                class="small-button"
                @click="moveTask(task, column.id, 1)"
                :disabled="isLastColumn(column.id)"
              >›</button>
              <button type="button" class="small-button danger" @click="deleteTask(task.id, column.id)">x</button>
            </div>
          </article>
        </div>

        <form class="task-form" @submit.prevent="createTask(column.id)">
          <input v-model="newTaskTitles[column.id]" placeholder="Tiêu đề task" />
          <button type="submit" class="button button-secondary">Thêm task</button>
        </form>
      </div>
    </div>

    <div v-else class="empty-state">
      <p>Chưa có cột nào. Bạn hãy tạo cột đầu tiên để bắt đầu quản lý công việc.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBoardStore } from '@/stores/board'
import type { Task } from '@/types'

const board = useBoardStore()
const route = useRoute()
const router = useRouter()
const projectId = Number(route.params.projectId)
const newColumnName = ref('')
const newTaskTitles = ref<Record<number, string>>({})

onMounted(async () => {
  if (!projectId || Number.isNaN(projectId)) {
    router.replace('/workspaces')
    return
  }
  await board.loadBoard(projectId)
})

function formatDate(input?: string | null) {
  if (!input) return ''
  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(input))
}

async function createColumn() {
  if (!newColumnName.value.trim()) return
  await board.createColumn(newColumnName.value)
  newColumnName.value = ''
}

async function createTask(columnId: number) {
  const title = newTaskTitles.value[columnId]
  if (!title?.trim()) return
  await board.createTask(columnId, { title, description: '' })
  newTaskTitles.value[columnId] = ''
}

async function moveTask(task: Task, currentColumnId: number, direction: number) {
  const currentIndex = board.columns.findIndex((column) => column.id === currentColumnId)
  if (currentIndex === -1) return

  const targetIndex = currentIndex + direction
  if (targetIndex < 0 || targetIndex >= board.columns.length) return

  const targetColumn = board.columns[targetIndex]
  if (!targetColumn) return

  const targetTasks = board.tasksByColumn[targetColumn.id] ?? []
  await board.moveTask(task.id, targetColumn.id, targetTasks.length)
}

function isFirstColumn(columnId: number) {
  return board.columns[0]?.id === columnId
}

function isLastColumn(columnId: number) {
  return board.columns[board.columns.length - 1]?.id === columnId
}

async function deleteColumn(columnId: number) {
  await board.deleteColumn(columnId)
}

async function deleteTask(taskId: number, columnId: number) {
  await board.deleteTask(taskId, columnId)
}
</script>

<style scoped>
.board-page {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.board-header {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: center;
}

.board-header h2 {
  margin: 0;
}

.board-actions {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.board-actions input {
  min-width: 260px;
  padding: 0.85rem 1rem;
  border: 1px solid #334155;
  border-radius: 0.85rem;
  background: #020617;
  color: #e2e8f0;
}

.board-columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
}

.board-column {
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 1rem;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  min-height: 420px;
}

.column-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.column-header h3 {
  margin: 0;
}

.column-actions {
  display: flex;
  gap: 0.5rem;
}

.icon-button {
  border: none;
  background: transparent;
  color: #f8fafc;
  font-size: 1.35rem;
  cursor: pointer;
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  flex: 1;
}

.task-card {
  padding: 1rem;
  background: #020617;
  border-radius: 0.9rem;
  border: 1px solid #334155;
}

.task-title {
  font-weight: 700;
  margin-bottom: 0.5rem;
}

.task-description {
  margin: 0;
  color: #cbd5e1;
}

.task-meta {
  margin-top: 0.75rem;
  color: #94a3b8;
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.task-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
}

.small-button {
  border: none;
  background: #1d4ed8;
  color: white;
  padding: 0.5rem 0.75rem;
  border-radius: 0.75rem;
  cursor: pointer;
}

.small-button.danger {
  background: #dc2626;
}

.task-form {
  margin-top: 1rem;
  display: grid;
  gap: 0.75rem;
}

.task-form input {
  width: 100%;
  padding: 0.85rem 1rem;
  border: 1px solid #334155;
  border-radius: 0.85rem;
  background: #020617;
  color: #e2e8f0;
}

.button-secondary {
  width: 100%;
  border: none;
  padding: 0.85rem 1rem;
  border-radius: 0.85rem;
  background: #475569;
  color: white;
  cursor: pointer;
}

.empty-state {
  padding: 3rem;
  text-align: center;
  border: 1px dashed #334155;
  border-radius: 1rem;
  color: #94a3b8;
}

.error {
  color: #f87171;
}
</style>
