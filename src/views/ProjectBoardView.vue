<template>
  <section class="board-page">
    <div class="board-header">
      <div class="header-left">
        <button class="back-button" @click="goBack" title="Quay lại danh sách workspace">←</button>
        <div>
          <h2>{{ board.selectedProject?.name || 'Bảng Kanban' }}</h2>
          <p>Project ID: {{ projectId }}</p>
        </div>
      </div>

      <form class="board-actions" @submit.prevent="createColumn">
        <input v-model="newColumnName" placeholder="Thêm cột..." />
        <button type="submit">+ Thêm</button>
      </form>
    </div>

    <!-- Breadcrumb navigation -->
    <div class="breadcrumb">
      <button @click="goToWorkspaces" class="breadcrumb-link">Workspaces</button>
      <span class="breadcrumb-separator">/</span>
      <span class="breadcrumb-current">{{ board.selectedProject?.name || 'Project' }}</span>
    </div>

    <div v-if="board.columns.length" class="board-columns">
      <div v-for="column in board.columns" :key="column.id" class="board-column">
        <div class="column-header">
          <div>
            <h3>{{ column.name }}</h3>
            <span>{{ board.tasksByColumn[column.id]?.length ?? 0 }}</span>
          </div>

          <button @click="deleteColumn(column.id)">×</button>
        </div>

        <form class="task-form" @submit.prevent="createTask(column.id)">
          <input v-model="newTaskTitles[column.id]" placeholder="Thêm task..." />
        </form>

        <div class="task-list">
          <div
            v-for="task in board.tasksByColumn[column.id] ?? []"
            :key="task.id"
            class="task-card"
            @click="openTaskDetails(task)"
          >
            <div class="task-title">{{ task.title }}</div>

            <div class="task-meta">
              <span>{{ task.status }}</span>
              <span v-if="task.dueDate">
                {{ formatDate(task.dueDate) }}
              </span>
            </div>

            <div class="task-actions">
              <button
                @click.stop="moveTaskLeft(task, column.id)"
                :disabled="isFirstColumn(column.id)"
                :class="{ disabled: isFirstColumn(column.id) }"
              >
                ‹
              </button>
              <button
                @click.stop="moveTaskRight(task, column.id)"
                :disabled="isLastColumn(column.id)"
                :class="{ disabled: isLastColumn(column.id) }"
              >
                ›
              </button>
              <button class="danger" @click.stop="deleteTask(task.id, column.id)">×</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="empty-state">Chưa có cột nào</div>

    <aside v-if="selectedTask" class="task-detail-panel">
      <div class="detail-header">
        <div>
          <h3>{{ selectedTask.title }}</h3>
          <p class="detail-status">{{ selectedTask.status }}</p>
        </div>
        <button class="modal-close" @click="closeTaskDetails">×</button>
      </div>

      <div class="task-detail-body">
        <p class="task-detail-text">{{ selectedTask.description || 'Chưa có mô tả cho task này.' }}</p>
        <div class="task-detail-meta">
          <span>Due: {{ selectedTask.dueDate ? formatDate(selectedTask.dueDate) : 'Chưa đặt hạn' }}</span>
          <span>Cột: {{ selectedColumnName }}</span>
        </div>
      </div>

      <div class="comment-section">
        <div class="comment-header">
          <h4>Bình luận ({{ taskComments.length }})</h4>
        </div>

        <div v-if="taskComments.length === 0" class="empty-state">
          <p>Chưa có bình luận nào</p>
        </div>

        <div v-for="comment in taskComments" :key="comment.id" class="comment-item">
          <div class="comment-top">
            <span class="comment-author">{{ comment.username }}</span>
            <span class="comment-date">{{ formatDate(comment.createdAt) }}</span>
            <button
              v-if="canDeleteComment(comment)"
              class="comment-delete"
              @click.stop="deleteComment(comment.id)"
            >
              Xóa
            </button>
          </div>
          <p class="comment-body">{{ comment.content }}</p>
        </div>

        <form class="comment-form" @submit.prevent="submitComment">
          <textarea v-model="commentText" rows="3" placeholder="Viết bình luận..." />
          <button type="submit" :disabled="!commentText.trim() || commentLoading">
            {{ commentLoading ? 'Đang gửi...' : 'Gửi bình luận' }}
          </button>
        </form>
      </div>
    </aside>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBoardStore } from '@/stores/board'
import { useAuthStore } from '@/stores/auth'
import { commentApi } from '@/services/api'
import { useNotificationStore } from '@/stores/notifications'
import type { Comment, Task } from '@/types'

const board = useBoardStore()
const auth = useAuthStore()
const notifications = useNotificationStore()
const route = useRoute()
const router = useRouter()

const projectId = Number(route.params.projectId)

const newColumnName = ref('')
const newTaskTitles = ref<Record<number, string>>({})
const loading = ref(true)
const selectedTask = ref<Task | null>(null)
const taskComments = ref<Comment[]>([])
const commentText = ref('')
const commentLoading = ref(false)

const selectedColumnName = computed(() => {
  const task = selectedTask.value

  if (!task) return 'Không xác định'

  const column = board.columns.find(
    (column) => column.id === task.columnId
  )

  return column?.name || 'Không xác định'
})

onMounted(async () => {
  if (!projectId || Number.isNaN(projectId)) {
    router.replace('/workspaces')
    return
  }

  try {
    await board.loadBoard(projectId)
  } finally {
    loading.value = false
  }
})

function goBack() {
  router.push('/workspaces')
}

function goToWorkspaces() {
  router.push('/workspaces')
}

function formatDate(input?: string | null) {
  if (!input) return ''
  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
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

  await board.createTask(columnId, {
    title,
    description: '',
  })

  newTaskTitles.value[columnId] = ''
}

async function openTaskDetails(task: Task) {
  selectedTask.value = task
  await loadTaskComments(task.id)
}

async function loadTaskComments(taskId: number) {
  taskComments.value = []
  try {
    taskComments.value = await commentApi.getComments(taskId)
  } catch (error) {
    console.error(error)
  }
}

async function submitComment() {
  if (!selectedTask.value || !commentText.value.trim()) return

  commentLoading.value = true
  try {
    await commentApi.createComment(selectedTask.value.id, {
      content: commentText.value.trim(),
    })
    commentText.value = ''
    if (selectedTask.value) {
      await loadTaskComments(selectedTask.value.id)
    }
    // Refresh notifications để cập nhật nếu có notification mới
    await notifications.refreshNotifications()
  } catch (error) {
    console.error(error)
  } finally {
    commentLoading.value = false
  }
}

async function deleteComment(commentId: number) {
  if (!confirm('Xóa bình luận này?')) return

  await commentApi.deleteComment(commentId)
  if (selectedTask.value) {
    await loadTaskComments(selectedTask.value.id)
  }
}

function canDeleteComment(comment: Comment) {
  return comment.username === auth.username
}

async function moveTaskLeft(task: Task, currentColumnId: number) {
  const currentIndex = board.columns.findIndex((c) => c.id === currentColumnId)
  if (currentIndex <= 0) return

  const targetColumn = board.columns[currentIndex - 1]
  if (!targetColumn) return

  const targetTasks = board.tasksByColumn[targetColumn.id] ?? []

  await board.moveTask(task.id, targetColumn.id, targetTasks.length)
}

async function moveTaskRight(task: Task, currentColumnId: number) {
  const currentIndex = board.columns.findIndex((c) => c.id === currentColumnId)
  if (currentIndex === -1 || currentIndex >= board.columns.length - 1) return

  const targetColumn = board.columns[currentIndex + 1]
  if (!targetColumn) return

  const targetTasks = board.tasksByColumn[targetColumn.id] ?? []

  await board.moveTask(task.id, targetColumn.id, targetTasks.length)
}

function isFirstColumn(columnId: number) {
  return board.columns[0]?.id === columnId
}

function isLastColumn(columnId: number) {
  return board.columns.length > 0 && board.columns[board.columns.length - 1]?.id === columnId
}

async function deleteColumn(columnId: number) {
  if (!confirm('Xóa cột này?')) return
  await board.deleteColumn(columnId)
}

async function deleteTask(taskId: number, columnId: number) {
  await board.deleteTask(taskId, columnId)
}

function closeTaskDetails() {
  selectedTask.value = null
  taskComments.value = []
  commentText.value = ''
}
</script>

<style scoped>
.board-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #0b0f1a;
  color: #e6e9ef;
  font-size: 14px;
}

.board-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #1c2333;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-button {
  background: transparent;
  border: 1px solid #1c2333;
  color: #e6e9ef;
  font-size: 20px;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.back-button:hover {
  background: #1c2333;
  border-color: #2563eb;
}

.board-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.board-header p {
  margin: 2px 0 0;
  font-size: 12px;
  color: #6b7280;
}

.breadcrumb {
  padding: 8px 16px;
  border-bottom: 1px solid #1c2333;
  background: #0d1117;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.breadcrumb-link {
  background: transparent;
  border: none;
  color: #60a5fa;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;
}

.breadcrumb-link:hover {
  background: #1c2333;
  color: #93c5fd;
}

.breadcrumb-separator {
  color: #6b7280;
}

.breadcrumb-current {
  color: #9ca3af;
}

.board-actions {
  display: flex;
  gap: 6px;
}

.board-actions input {
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #1c2333;
  background: transparent;
  color: #e6e9ef;
}

.board-actions button {
  background: #2563eb;
  border: none;
  padding: 6px 10px;
  border-radius: 6px;
  color: white;
  cursor: pointer;
}

.board-columns {
  display: flex;
  gap: 20px;
  padding: 16px;
  overflow-x: auto;
  flex: 1;
}

.board-column {
  width: 260px;
  min-width: 260px;
}

.column-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
}

.column-header h3 {
  font-size: 13px;
  font-weight: 600;
}

.column-header span {
  font-size: 12px;
  color: #6b7280;
}

.task-list {
  display: flex;
  flex-direction: column;
}

.task-card {
  padding: 8px;
  border-radius: 6px;
  background: transparent;
  transition: 0.15s;
  cursor: pointer;
  border: 1px solid transparent;
}

.task-card:hover {
  background: #141a2a;
  border-color: #1c2333;
}

.task-title {
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 2px;
}

.task-meta {
  font-size: 11px;
  color: #6b7280;
  display: flex;
  justify-content: space-between;
}

.task-actions {
  display: flex;
  gap: 4px;
  margin-top: 4px;
  opacity: 0;
  transition: 0.15s;
}

.task-card:hover .task-actions {
  opacity: 1;
}

.task-actions button {
  flex: 1;
  border: none;
  background: transparent;
  color: #6b7280;
  cursor: pointer;
}

.task-actions button.disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.task-actions .danger {
  color: #ef4444;
}

.task-form input {
  width: 100%;
  margin-top: 6px;
  padding: 6px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: #9ca3af;
}

.empty-state {
  padding: 40px;
  text-align: center;
  color: #6b7280;
}

.task-detail-panel {
  margin: 16px;
  padding: 20px;
  background: #0d1117;
  border: 1px solid #1c2333;
  border-radius: 16px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
}

.detail-header h3 {
  margin: 0;
  font-size: 18px;
}

.detail-status {
  display: inline-flex;
  margin-top: 6px;
  padding: 4px 10px;
  background: #1e293b;
  border-radius: 999px;
  font-size: 12px;
  color: #94a3b8;
}

.task-detail-body {
  margin-bottom: 20px;
}

.task-detail-text {
  color: #cbd5e1;
  line-height: 1.6;
  margin-bottom: 12px;
}

.task-detail-meta {
  display: flex;
  gap: 12px;
  font-size: 13px;
  color: #94a3b8;
}

.comment-section {
  border-top: 1px solid #1c2333;
  padding-top: 20px;
}

.comment-header h4 {
  margin: 0 0 14px 0;
  font-size: 16px;
}

.comment-item {
  padding: 14px 16px;
  border: 1px solid #1c2333;
  border-radius: 12px;
  background: #111827;
  margin-bottom: 12px;
}

.comment-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  font-size: 12px;
  color: #94a3b8;
}

.comment-author {
  color: #e2e8f0;
  font-weight: 600;
}

.comment-body {
  margin: 0;
  color: #d1d5db;
  line-height: 1.6;
}

.comment-delete {
  background: transparent;
  border: none;
  color: #f87171;
  cursor: pointer;
}

.comment-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.comment-form textarea {
  width: 100%;
  min-height: 90px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid #1c2333;
  background: #111827;
  color: #e2e8f0;
  resize: vertical;
}

.comment-form button {
  align-self: flex-end;
  background: #2563eb;
  border: none;
  color: white;
  padding: 10px 18px;
  border-radius: 10px;
  cursor: pointer;
}

.comment-form button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>

<style scoped>
.board-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #0b0f1a;
  color: #e6e9ef;
  font-size: 14px;
}

.board-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #1c2333;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-button {
  background: transparent;
  border: 1px solid #1c2333;
  color: #e6e9ef;
  font-size: 20px;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.back-button:hover {
  background: #1c2333;
  border-color: #2563eb;
}

.board-header h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.board-header p {
  margin: 2px 0 0;
  font-size: 12px;
  color: #6b7280;
}

/* Breadcrumb navigation */
.breadcrumb {
  padding: 8px 16px;
  border-bottom: 1px solid #1c2333;
  background: #0d1117;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.breadcrumb-link {
  background: transparent;
  border: none;
  color: #60a5fa;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;
}

.breadcrumb-link:hover {
  background: #1c2333;
  color: #93c5fd;
}

.breadcrumb-separator {
  color: #6b7280;
}

.breadcrumb-current {
  color: #9ca3af;
}

.board-actions {
  display: flex;
  gap: 6px;
}

.board-actions input {
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid #1c2333;
  background: transparent;
  color: #e6e9ef;
}

.board-actions button {
  background: #2563eb;
  border: none;
  padding: 6px 10px;
  border-radius: 6px;
  color: white;
  cursor: pointer;
}

.board-columns {
  display: flex;
  gap: 20px;
  padding: 16px;
  overflow-x: auto;
  flex: 1;
}

.board-column {
  width: 260px;
  min-width: 260px;
}

.column-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
}

.column-header h3 {
  font-size: 13px;
  font-weight: 600;
}

.column-header span {
  font-size: 12px;
  color: #6b7280;
}

.task-list {
  display: flex;
  flex-direction: column;
}

.task-card {
  padding: 8px;
  border-radius: 6px;
  background: transparent;
  transition: 0.15s;
  cursor: pointer;
}

.task-card:hover {
  background: #141a2a;
}

.task-title {
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 2px;
}

.task-meta {
  font-size: 11px;
  color: #6b7280;
  display: flex;
  justify-content: space-between;
}

.task-actions {
  display: flex;
  gap: 4px;
  margin-top: 4px;
  opacity: 0;
  transition: 0.15s;
}

.task-card:hover .task-actions {
  opacity: 1;
}

.task-actions button {
  flex: 1;
  border: none;
  background: transparent;
  color: #6b7280;
  cursor: pointer;
}

.task-actions button.disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.task-actions .danger {
  color: #ef4444;
}

.task-form input {
  width: 100%;
  margin-top: 6px;
  padding: 6px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: #9ca3af;
}

.empty-state {
  padding: 40px;
  text-align: center;
  color: #6b7280;
}
</style>
