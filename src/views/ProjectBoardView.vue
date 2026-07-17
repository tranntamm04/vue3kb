<template>
  <section class="board-page">
    <header class="board-header">
      <div>
        <router-link class="back-link" to="/workspaces">← Workspace</router-link>
        <h1>{{ board.selectedProject?.name || 'Bảng công việc' }}</h1>
        <p>{{ board.columns.length }} cột, {{ board.totalTasks }} task, vai trò {{ roleLabel(currentRole) }}</p>
      </div>
      <div class="board-actions">
        <span v-if="isArchived" class="status-pill archived">Đã lưu trữ</span>
        <button v-if="canManageBoard && !isArchived" class="btn" type="button" @click="openColumnModal">Thêm cột</button>
      </div>
    </header>

    <div v-if="board.loading && !board.columns.length" class="loading-state">
      <div class="spinner" />
      <span>Đang tải bảng...</span>
    </div>

    <div v-else class="kanban-wrap">
      <div class="kanban-board" @dragover.prevent>
        <section
          v-for="(column, columnIndex) in board.columns"
          :key="column.id"
          class="kanban-column"
          :class="{ dragging: draggedColumnId === column.id }"
          :draggable="canManageBoard && !isArchived"
          @dragstart="onColumnDragStart(column.id)"
          @dragend="clearDragState"
          @drop="onColumnDrop(columnIndex)"
        >
          <header class="column-header">
            <div>
              <h2>{{ column.name }}</h2>
              <span>{{ tasksFor(column.id).length }} task</span>
            </div>
            <div v-if="canManageBoard && !isArchived" class="column-actions">
              <button class="icon-btn" type="button" title="Thêm task" @click.stop="openTaskModal(column.id)">+</button>
              <button class="icon-btn danger" type="button" title="Xóa cột" @click.stop="openDeleteColumnConfirm(column.id)">-</button>
            </div>
          </header>

          <div
            class="task-list"
            @dragover.prevent
            @drop.stop="onTaskDrop(column.id, tasksFor(column.id).length)"
          >
            <article
              v-for="(task, taskIndex) in tasksFor(column.id)"
              :key="task.id"
              class="task-card"
              :class="{ locked: !canEditTask(task) }"
              :draggable="canEditTask(task) && !isArchived"
              @click="openTaskDetails(task)"
              @dragstart.stop="onTaskDragStart(task, column.id)"
              @dragend="clearDragState"
              @dragover.prevent
              @drop.stop="onTaskDrop(column.id, taskIndex)"
            >
              <div class="task-topline">
                <strong>{{ task.title }}</strong>
                <span v-if="task.assigneeId" class="assignee-chip">{{ memberName(task.assigneeId) }}</span>
              </div>
              <p v-if="task.description">{{ task.description }}</p>
              <time v-if="task.dueDate">{{ formatDate(task.dueDate) }}</time>
            </article>

            <button
              v-if="!isArchived"
              class="add-task-row"
              type="button"
              @click="openTaskModal(column.id)"
            >
              + Thêm task
            </button>
          </div>
        </section>
      </div>
    </div>

    <div v-if="showColumnModal" class="modal-overlay" @click.self="closeColumnModal">
      <div class="modal">
        <div class="modal-header">
          <h3>Thêm cột</h3>
          <button class="icon-btn" type="button" title="Đóng" @click="closeColumnModal">x</button>
        </div>
        <form @submit.prevent="createColumn">
          <div class="modal-body">
            <label class="field">
              Tên cột
              <input v-model="newColumnName" type="text" placeholder="Ví dụ: Review" autofocus />
            </label>
          </div>
          <div class="modal-footer">
            <button class="btn secondary" type="button" @click="closeColumnModal">Hủy</button>
            <button class="btn" type="submit" :disabled="!newColumnName.trim()">Tạo</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showTaskModal" class="modal-overlay" @click.self="closeTaskModal">
      <div class="modal">
        <div class="modal-header">
          <h3>Thêm task</h3>
          <button class="icon-btn" type="button" title="Đóng" @click="closeTaskModal">x</button>
        </div>
        <form @submit.prevent="createTask">
          <div class="modal-body">
            <label class="field">
              Tiêu đề
              <input v-model="taskDraft.title" type="text" placeholder="Ví dụ: Thiết kế lại luồng invite" autofocus />
            </label>
            <label class="field">
              Mô tả
              <textarea v-model="taskDraft.description" rows="4" placeholder="Ghi chú ngắn cho task"></textarea>
            </label>
            <label class="field">
              Người phụ trách
              <select v-model="taskDraft.assigneeId">
                <option value="">Chưa gán</option>
                <option v-for="member in members" :key="member.id" :value="member.id">{{ member.username }}</option>
              </select>
            </label>
            <label class="field">
              Hạn xử lý
              <input v-model="taskDraft.dueDate" type="date" />
            </label>
          </div>
          <div class="modal-footer">
            <button class="btn secondary" type="button" @click="closeTaskModal">Hủy</button>
            <button class="btn" type="submit" :disabled="!taskDraft.title.trim()">Tạo task</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="selectedTask" class="modal-overlay" @click.self="closeTaskDetails">
      <div class="modal task-modal">
        <div class="modal-header">
          <h3>Chi tiết task</h3>
          <button class="icon-btn" type="button" title="Đóng" @click="closeTaskDetails">x</button>
        </div>
        <form @submit.prevent="saveTask">
          <div class="modal-body">
            <label class="field">
              Tiêu đề
              <input v-model="taskEditor.title" type="text" :disabled="!canEditSelectedTask" />
            </label>
            <label class="field">
              Mô tả
              <textarea v-model="taskEditor.description" rows="5" :disabled="!canEditSelectedTask"></textarea>
            </label>
            <label class="field">
              Người phụ trách
              <select v-model="taskEditor.assigneeId" :disabled="!canEditSelectedTask">
                <option value="">Chưa gán</option>
                <option v-for="member in members" :key="member.id" :value="member.id">{{ member.username }}</option>
              </select>
            </label>
            <label class="field">
              Hạn xử lý
              <input v-model="taskEditor.dueDate" type="date" :disabled="!canEditSelectedTask" />
            </label>

            <section class="comments-section">
              <h4>Bình luận</h4>
              <div v-if="comments.length === 0" class="comment-empty">Chưa có bình luận</div>
              <article v-for="comment in comments" :key="comment.id" class="comment-item">
                <strong>{{ comment.username }}</strong>
                <p>{{ comment.content }}</p>
              </article>
              <form class="comment-form" @submit.prevent="createComment">
                <input v-model="newComment" type="text" placeholder="Viết bình luận..." />
                <button class="btn secondary" type="submit" :disabled="!newComment.trim()">Gửi</button>
              </form>
            </section>
          </div>
          <div class="modal-footer split-actions">
            <button
              v-if="canManageBoard && !isArchived"
              class="btn danger"
              type="button"
              @click="openDeleteTaskConfirm"
            >
              Xóa task
            </button>
            <span />
            <button class="btn secondary" type="button" @click="closeTaskDetails">Đóng</button>
            <button class="btn" type="submit" :disabled="!canEditSelectedTask || !taskEditor.title.trim()">Lưu</button>
          </div>
        </form>
      </div>
    </div>

    <ConfirmDialog
      :open="confirmAction === 'delete-column'"
      title="Xóa cột?"
      message="Tất cả task trong cột này cũng sẽ bị xóa. Hành động này không thể hoàn tác."
      confirm-label="Xóa cột"
      loading-label="Đang xóa..."
      danger
      :loading="actionLoading"
      @cancel="closeConfirm"
      @confirm="confirmDeleteColumn"
    />

    <ConfirmDialog
      :open="confirmAction === 'delete-task'"
      title="Xóa task?"
      message="Task, bình luận và thông báo liên quan sẽ bị xóa vĩnh viễn."
      confirm-label="Xóa task"
      loading-label="Đang xóa..."
      danger
      :loading="actionLoading"
      @cancel="closeConfirm"
      @confirm="confirmDeleteTask"
    />

    <div v-if="board.error" class="toast-error">
      <span>{{ board.error }}</span>
      <button type="button" @click="board.resetError()">x</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useBoardStore } from '@/stores/board'
import { useAuthStore } from '@/stores/auth'
import { commentApi, workspaceApi } from '@/services/api'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import type { Comment, Task, WorkspaceMember } from '@/types'

const route = useRoute()
const board = useBoardStore()
const auth = useAuthStore()

const members = ref<WorkspaceMember[]>([])
const showColumnModal = ref(false)
const showTaskModal = ref(false)
const selectedTask = ref<Task | null>(null)
const selectedTaskColumnId = ref<number | null>(null)
const newColumnName = ref('')
const newComment = ref('')
const comments = ref<Comment[]>([])
const pendingColumnId = ref<number | null>(null)
const confirmAction = ref<'delete-column' | 'delete-task' | ''>('')
const actionLoading = ref(false)
const draggedTask = ref<{ taskId: number; sourceColumnId: number } | null>(null)
const draggedColumnId = ref<number | null>(null)
const taskDraft = reactive({ title: '', description: '', dueDate: '', assigneeId: '' as number | '' })
const taskEditor = reactive({ title: '', description: '', dueDate: '', assigneeId: '' as number | '' })

const projectId = computed(() => Number(route.params.projectId))
const isArchived = computed(() => board.selectedProject?.status === 'ARCHIVED')
const currentMember = computed(() => members.value.find((member) => member.username === auth.username))
const currentUserId = computed(() => currentMember.value?.id ?? null)
const currentRole = computed(() => currentMember.value?.role ?? '')
const canManageBoard = computed(() => ['OWNER', 'ADMIN'].includes(currentRole.value))
const canEditSelectedTask = computed(() => selectedTask.value != null && canEditTask(selectedTask.value))

onMounted(async () => {
  await board.loadBoard(projectId.value)
  if (board.selectedProject?.workspaceId) {
    members.value = await workspaceApi.getMembers(board.selectedProject.workspaceId)
  }
})

function tasksFor(columnId: number) {
  return board.tasksByColumn[columnId] ?? []
}

function roleLabel(role: string) {
  if (role === 'OWNER') return 'Chủ sở hữu'
  if (role === 'ADMIN') return 'Quản trị'
  if (role === 'MEMBER') return 'Thành viên'
  return 'đang tải'
}

function memberName(memberId: number) {
  return members.value.find((member) => member.id === memberId)?.username ?? 'Đã gán'
}

function canEditTask(task: Task) {
  if (isArchived.value) return false
  if (canManageBoard.value) return true
  return task.createdById === currentUserId.value || task.assigneeId === currentUserId.value
}

function formatDate(input: string) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(
    new Date(input),
  )
}

function toDateInput(input?: string | null) {
  if (!input) return ''
  return input.slice(0, 10)
}

function normalizeAssignee(value: number | '') {
  return value === '' ? null : Number(value)
}

function openColumnModal() {
  newColumnName.value = ''
  showColumnModal.value = true
}

function closeColumnModal() {
  showColumnModal.value = false
}

async function createColumn() {
  await board.createColumn(newColumnName.value)
  showColumnModal.value = false
}

function openTaskModal(columnId: number) {
  selectedTaskColumnId.value = columnId
  taskDraft.title = ''
  taskDraft.description = ''
  taskDraft.dueDate = ''
  taskDraft.assigneeId = ''
  showTaskModal.value = true
}

function closeTaskModal() {
  showTaskModal.value = false
}

async function createTask() {
  if (!selectedTaskColumnId.value) return
  await board.createTask(selectedTaskColumnId.value, {
    title: taskDraft.title,
    description: taskDraft.description,
    dueDate: taskDraft.dueDate,
    assigneeId: normalizeAssignee(taskDraft.assigneeId),
  })
  showTaskModal.value = false
}

async function openTaskDetails(task: Task) {
  selectedTask.value = task
  selectedTaskColumnId.value = task.columnId
  taskEditor.title = task.title
  taskEditor.description = task.description ?? ''
  taskEditor.dueDate = toDateInput(task.dueDate)
  taskEditor.assigneeId = task.assigneeId ?? ''
  comments.value = await commentApi.getComments(task.id)
}

function closeTaskDetails() {
  selectedTask.value = null
  comments.value = []
  newComment.value = ''
}

async function saveTask() {
  if (!selectedTask.value || !selectedTaskColumnId.value || !canEditSelectedTask.value) return
  const updated = await board.updateTask(selectedTask.value.id, selectedTaskColumnId.value, {
    title: taskEditor.title,
    description: taskEditor.description,
    dueDate: taskEditor.dueDate,
    assigneeId: normalizeAssignee(taskEditor.assigneeId),
  })
  selectedTask.value = updated
}

async function createComment() {
  if (!selectedTask.value || !newComment.value.trim()) return
  const created = await commentApi.createComment(selectedTask.value.id, { content: newComment.value.trim() })
  comments.value = [...comments.value, created]
  newComment.value = ''
}

function openDeleteColumnConfirm(columnId: number) {
  pendingColumnId.value = columnId
  confirmAction.value = 'delete-column'
}

function openDeleteTaskConfirm() {
  confirmAction.value = 'delete-task'
}

function closeConfirm() {
  if (actionLoading.value) return
  confirmAction.value = ''
  pendingColumnId.value = null
}

async function confirmDeleteColumn() {
  if (!pendingColumnId.value) return
  actionLoading.value = true
  try {
    await board.deleteColumn(pendingColumnId.value)
    confirmAction.value = ''
    pendingColumnId.value = null
  } finally {
    actionLoading.value = false
  }
}

async function confirmDeleteTask() {
  if (!selectedTask.value || !selectedTaskColumnId.value) return
  actionLoading.value = true
  try {
    await board.deleteTask(selectedTask.value.id, selectedTaskColumnId.value)
    confirmAction.value = ''
    closeTaskDetails()
  } finally {
    actionLoading.value = false
  }
}

function onTaskDragStart(task: Task, sourceColumnId: number) {
  if (!canEditTask(task)) return
  draggedTask.value = { taskId: task.id, sourceColumnId }
}

async function onTaskDrop(targetColumnId: number, targetIndex: number) {
  if (!draggedTask.value) return
  await board.moveTask(draggedTask.value.taskId, targetColumnId, targetIndex)
  draggedTask.value = null
}

function onColumnDragStart(columnId: number) {
  draggedColumnId.value = columnId
}

async function onColumnDrop(targetIndex: number) {
  if (!draggedColumnId.value) return
  await board.reorderColumn(draggedColumnId.value, targetIndex)
  draggedColumnId.value = null
}

function clearDragState() {
  draggedTask.value = null
  draggedColumnId.value = null
}
</script>

<style scoped>
.board-page {
  min-height: calc(100vh - 58px);
  padding: 22px;
}

.board-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.back-link {
  display: inline-flex;
  margin-bottom: 8px;
  color: var(--muted);
  font-weight: 700;
}

.board-header h1 {
  margin: 0;
  color: var(--text-strong);
  font-size: 30px;
}

.board-header p {
  margin: 8px 0 0;
  color: var(--muted);
}

.board-actions,
.column-actions,
.task-topline,
.split-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--surface-muted);
  color: var(--muted);
  font-size: 12px;
  font-weight: 800;
}

.kanban-wrap {
  overflow-x: auto;
  padding-bottom: 18px;
}

.kanban-board {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(300px, 340px);
  align-items: start;
  gap: 14px;
  min-height: calc(100vh - 170px);
}

.kanban-column {
  display: grid;
  grid-template-rows: auto minmax(160px, 1fr);
  max-height: calc(100vh - 170px);
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-soft);
}

.kanban-column.dragging {
  opacity: 0.55;
}

.column-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px;
  border-bottom: 1px solid var(--border);
}

.column-header h2 {
  margin: 0;
  color: var(--text-strong);
  font-size: 16px;
}

.column-header span {
  color: var(--muted);
  font-size: 12px;
}

.icon-btn.danger {
  color: var(--danger);
}

.task-list {
  display: grid;
  align-content: start;
  gap: 10px;
  min-height: 160px;
  padding: 12px;
  overflow: auto;
}

.task-card {
  display: grid;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.task-card:hover {
  border-color: var(--accent);
}

.task-card.locked {
  cursor: default;
}

.task-topline {
  justify-content: space-between;
  align-items: flex-start;
}

.task-topline strong {
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--text-strong);
}

.task-card p {
  margin: 0;
  color: var(--muted);
  line-height: 1.45;
}

.task-card time {
  color: var(--warning);
  font-size: 12px;
  font-weight: 700;
}

.assignee-chip {
  flex: 0 0 auto;
  max-width: 120px;
  overflow: hidden;
  padding: 4px 7px;
  border-radius: 999px;
  background: #dbeafe;
  color: var(--accent);
  font-size: 11px;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.add-task-row {
  min-height: 38px;
  border: 1px dashed var(--border);
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  font-weight: 800;
}

.add-task-row:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.task-modal {
  width: min(780px, 100%);
}

.comments-section {
  display: grid;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.comments-section h4 {
  margin: 0;
}

.comment-empty {
  color: var(--muted);
}

.comment-item {
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-soft);
}

.comment-item p {
  margin: 4px 0 0;
}

.comment-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
}

.comment-form input {
  padding: 10px 12px;
}

.split-actions {
  justify-content: flex-end;
}

.split-actions span {
  flex: 1;
}

.toast-error {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 1100;
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: min(420px, calc(100vw - 36px));
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--danger);
  color: #fff;
  box-shadow: var(--shadow-lg);
}

.toast-error button {
  border: 0;
  background: transparent;
  color: #fff;
  font-weight: 800;
}

@media (max-width: 720px) {
  .board-page {
    padding: 14px;
  }

  .board-header {
    display: grid;
  }

  .kanban-board {
    grid-auto-columns: minmax(280px, 88vw);
  }

  .comment-form {
    grid-template-columns: 1fr;
  }
}
</style>
