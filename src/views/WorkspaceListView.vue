<template>
  <section class="workspace-page">
    <div class="workspace-container">
      <aside class="workspace-sidebar">
        <div class="sidebar-header">
          <h2>Workspaces</h2>
          <button class="create-workspace-btn" @click="showCreateWorkspaceModal = true">
            <span>+</span> Tạo mới
          </button>
        </div>

        <div v-if="board.loading && !board.workspaces.length" class="loading-state">
          <div class="spinner"></div>
          <p>Đang tải workspaces...</p>
        </div>

        <div v-else-if="board.workspaces.length === 0" class="empty-state">
          <p>Chưa có workspace nào</p>
          <button class="btn-secondary" @click="showCreateWorkspaceModal = true">
            Tạo workspace đầu tiên
          </button>
        </div>

        <div v-else class="workspace-list">
          <div
            v-for="workspace in board.workspaces"
            :key="workspace.id"
            :class="['workspace-item', { active: workspace.id === board.selectedWorkspaceId }]"
            @click="selectWorkspace(workspace.id)"
          >
            <div class="workspace-icon">
              {{ getWorkspaceIcon(workspace.name) }}
            </div>
            <div class="workspace-info">
              <div class="workspace-name">{{ workspace.name }}</div>
              <div class="workspace-date">{{ formatRelativeTime(workspace.createdAt) }}</div>
            </div>
          </div>
        </div>
      </aside>

      <main class="workspace-main">
        <div v-if="!board.selectedWorkspaceId" class="welcome-state">
          <div class="welcome-icon">🏢</div>
          <h3>Chọn một workspace</h3>
          <p>Chọn workspace từ danh sách bên trái để xem và quản lý dự án</p>
        </div>

        <template v-else>
          <div class="main-header">
            <div>
              <div class="header-info">
                <h2>
                  {{ currentWorkspace?.name || 'Workspace' }}
                  <span class="project-count">{{ board.projects.length }} dự án</span>
                </h2>
                <p>Quản lý dự án Kanban trong workspace này</p>
              </div>
              <div class="workspace-actions">
                <button class="btn-secondary" type="button" @click="openMembersModal">
                  Thành viên
                </button>
                <button class="btn-secondary" type="button" @click="showInviteModal = true">
                  Mời thành viên
                </button>
                <button class="btn-secondary danger" type="button" @click="confirmDeleteWorkspace">
                  Xóa workspace
                </button>
              </div>
            </div>

            <button class="create-project-btn" @click="showCreateProjectModal = true">
              <span>+</span> Dự án mới
            </button>
          </div>

          <div v-if="board.loading && !board.projects.length" class="loading-state">
            <div class="spinner"></div>
            <p>Đang tải dự án...</p>
          </div>

          <div v-else-if="board.projects.length === 0" class="empty-state">
            <div class="empty-icon">📁</div>
            <p>Chưa có dự án nào</p>
            <button class="btn-primary" @click="showCreateProjectModal = true">
              Tạo dự án đầu tiên
            </button>
          </div>

          <div v-else class="projects-grid">
            <router-link
              v-for="project in board.projects"
              :key="project.id"
              :to="`/projects/${project.id}`"
              class="project-card"
            >
              <div class="project-header">
                <div class="project-icon">{{ getProjectIcon(project.name) }}</div>
                <div class="project-status" :class="getStatusClass(project.status)">
                  {{ project.status || 'Active' }}
                </div>
              </div>
              <h4 class="project-name">{{ project.name }}</h4>
            </router-link>
          </div>
        </template>
      </main>
    </div>

    <div
      v-if="showCreateWorkspaceModal"
      class="modal-overlay"
      @click.self="showCreateWorkspaceModal = false"
    >
      <div class="modal">
        <div class="modal-header">
          <h3>Tạo workspace mới</h3>
          <button class="modal-close" @click="showCreateWorkspaceModal = false">×</button>
        </div>
        <form @submit.prevent="createWorkspace">
          <div class="modal-body">
            <label>Tên workspace</label>
            <input
              v-model="newWorkspace"
              type="text"
              placeholder="Ví dụ: Công ty ABC, Dự án XYZ..."
              autofocus
            />
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="showCreateWorkspaceModal = false">
              Hủy
            </button>
            <button type="submit" class="btn-primary" :disabled="!newWorkspace.trim()">
              Tạo workspace
            </button>
          </div>
        </form>
      </div>
    </div>

    <div
      v-if="showCreateProjectModal"
      class="modal-overlay"
      @click.self="showCreateProjectModal = false"
    >
      <div class="modal">
        <div class="modal-header">
          <h3>Tạo dự án mới</h3>
          <button class="modal-close" @click="showCreateProjectModal = false">×</button>
        </div>
        <form @submit.prevent="createProject">
          <div class="modal-body">
            <label>Tên dự án</label>
            <input
              v-model="newProject"
              type="text"
              placeholder="Ví dụ: Website, Mobile App, Backend..."
              autofocus
            />
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="showCreateProjectModal = false">
              Hủy
            </button>
            <button type="submit" class="btn-primary" :disabled="!newProject.trim()">
              Tạo dự án
            </button>
          </div>
        </form>
      </div>
    </div>

    <div
      v-if="showInviteModal"
      class="modal-overlay"
      @click.self="showInviteModal = false"
    >
      <div class="modal">
        <div class="modal-header">
          <h3>Mời thành viên</h3>
          <button class="modal-close" @click="showInviteModal = false">×</button>
        </div>
        <form @submit.prevent="inviteMember">
          <div class="modal-body">
            <label>Email người dùng</label>
            <input v-model="inviteEmail" type="email" placeholder="example@domain.com" autofocus />
            <label>Vai trò</label>
            <select v-model="inviteRole">
              <option value="MEMBER">Thành viên</option>
              <option value="ADMIN">Quản trị</option>
              <option value="OWNER">Chủ sở hữu</option>
            </select>
            <p class="modal-note">Lời mời sẽ được gửi tới email và người nhận sẽ có thể tham gia workspace.</p>
            <p class="success" v-if="inviteMessage">{{ inviteMessage }}</p>
            <p class="error" v-else-if="workspaceActionError">{{ workspaceActionError }}</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="showInviteModal = false">
              Hủy
            </button>
            <button type="submit" class="btn-primary" :disabled="!inviteEmail.trim()">
              Gửi lời mời
            </button>
          </div>
        </form>
      </div>
    </div>

    <div
      v-if="showMembersModal"
      class="modal-overlay"
      @click.self="showMembersModal = false"
    >
      <div class="modal">
        <div class="modal-header">
          <h3>Thành viên workspace</h3>
          <button class="modal-close" @click="showMembersModal = false">×</button>
        </div>
        <div class="modal-body">
          <div v-if="membersLoading" class="loading-state">
            <div class="spinner"></div>
            <p>Đang tải thành viên...</p>
          </div>
          <div v-else-if="workspaceMembers.length === 0" class="empty-state">
            <p>Chưa có thành viên nào trong workspace</p>
          </div>
          <table v-else class="members-table">
            <thead>
              <tr>
                <th>Tên</th>
                <th>Email</th>
                <th>Vai trò</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="member in workspaceMembers" :key="member.id">
                <td>{{ member.username }}</td>
                <td>{{ member.email }}</td>
                <td>{{ member.role }}</td>
              </tr>
            </tbody>
          </table>
          <p class="error" v-if="workspaceActionError">{{ workspaceActionError }}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="showMembersModal = false">
            Đóng
          </button>
        </div>
      </div>
    </div>

    <div v-if="board.error" class="toast-error">
      {{ board.error }}
      <button @click="board.resetError()">×</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useBoardStore } from '@/stores/board'
import { workspaceApi } from '@/services/api'
import { useNotificationStore } from '@/stores/notifications'
import type { WorkspaceMember } from '@/types'

const board = useBoardStore()
const notifications = useNotificationStore()

const newWorkspace = ref('')
const newProject = ref('')
const showCreateWorkspaceModal = ref(false)
const showCreateProjectModal = ref(false)
const showInviteModal = ref(false)
const showMembersModal = ref(false)
const inviteEmail = ref('')
const inviteRole = ref('MEMBER')
const inviteMessage = ref('')
const workspaceActionError = ref('')
const workspaceMembers = ref<WorkspaceMember[]>([])
const membersLoading = ref(false)

const currentWorkspace = computed(() => {
  return board.workspaces.find((w) => w.id === board.selectedWorkspaceId)
})

onMounted(async () => {
  await board.loadWorkspaces()

  const firstWorkspace = board.workspaces[0]
  if (firstWorkspace) {
    board.selectedWorkspaceId = firstWorkspace.id
    await board.loadProjects(firstWorkspace.id)
  }
})

function formatDate(date: string) {
  if (!date) return 'Mới tạo'
  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date))
}

function formatRelativeTime(date: string) {
  if (!date) return 'Mới tạo'
  const created = new Date(date)
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Hôm nay'
  if (diffDays === 1) return 'Hôm qua'
  if (diffDays < 7) return `${diffDays} ngày trước`
  return formatDate(date)
}

function getWorkspaceIcon(name: string) {
  return name.charAt(0).toUpperCase()
}

function getProjectIcon(name: string) {
  return name.charAt(0).toUpperCase()
}

function getStatusClass(status: string) {
  const statusMap: Record<string, string> = {
    active: 'status-active',
    completed: 'status-completed',
    archived: 'status-archived',
  }
  return statusMap[status?.toLowerCase()] || 'status-active'
}

async function selectWorkspace(workspaceId: number) {
  if (board.selectedWorkspaceId === workspaceId) return
  board.selectedWorkspaceId = workspaceId
  newProject.value = ''
  await board.loadProjects(workspaceId)
}

async function createWorkspace() {
  if (!newWorkspace.value.trim()) return
  await board.createWorkspace(newWorkspace.value)
  newWorkspace.value = ''
  showCreateWorkspaceModal.value = false
}

async function createProject() {
  if (!newProject.value.trim() || !board.selectedWorkspaceId) return

  await board.createProject({
    name: newProject.value,
    workspaceId: board.selectedWorkspaceId,
  })

  newProject.value = ''
  showCreateProjectModal.value = false
}

async function openMembersModal() {
  if (!board.selectedWorkspaceId) return
  showMembersModal.value = true
  workspaceActionError.value = ''
  membersLoading.value = true

  try {
    workspaceMembers.value = await workspaceApi.getMembers(board.selectedWorkspaceId)
  } catch (error) {
    workspaceActionError.value = error instanceof Error ? error.message : 'Không tải được thành viên.'
  } finally {
    membersLoading.value = false
  }
}

async function inviteMember() {
  if (!inviteEmail.value.trim() || !board.selectedWorkspaceId) return
  workspaceActionError.value = ''

  try {
    await workspaceApi.inviteUser(board.selectedWorkspaceId, {
      email: inviteEmail.value.trim(),
      role: inviteRole.value,
    })
    inviteMessage.value = 'Lời mời đã được gửi.'
    inviteEmail.value = ''
    inviteRole.value = 'MEMBER'
    // Refresh notifications để hiển thị nếu có user đã tồn tại
    await notifications.refreshNotifications()
  } catch (error) {
    workspaceActionError.value = error instanceof Error ? error.message : 'Không gửi được lời mời.'
  }
}

async function confirmDeleteWorkspace() {
  if (!board.selectedWorkspaceId) return

  const confirmed = confirm(
    'Xác nhận xóa workspace này? Hành động không thể hoàn tác.'
  )

  if (!confirmed) return

  await board.deleteWorkspace(board.selectedWorkspaceId)

  const firstWorkspace = board.workspaces[0]

  if (firstWorkspace) {
    await selectWorkspace(firstWorkspace.id)
  }
}
</script>

<style scoped>
.workspace-page {
  min-height: 100vh;
  background: #0b0f1a;
}

.workspace-container {
  display: flex;
  height: calc(100vh - 60px);
  gap: 0;
}

/* Sidebar Styles */
.workspace-sidebar {
  width: 320px;
  background: #0d1117;
  border-right: 1px solid #1c2333;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid #1c2333;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #e6e9ef;
}

.create-workspace-btn {
  background: #2563eb;
  border: none;
  padding: 8px 12px;
  border-radius: 6px;
  color: white;
  cursor: pointer;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 0.2s;
}

.create-workspace-btn:hover {
  background: #1d4ed8;
  transform: translateY(-1px);
}

.workspace-list {
  flex: 1;
  padding: 12px;
}

.workspace-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 4px;
}

.workspace-item:hover {
  background: #1c2333;
}

.workspace-item.active {
  background: #1e293b;
  border-left: 3px solid #2563eb;
}

.workspace-icon {
  width: 40px;
  height: 40px;
  background: #2563eb;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 18px;
  color: white;
}

.workspace-info {
  flex: 1;
}

.workspace-name {
  font-weight: 500;
  color: #e6e9ef;
  margin-bottom: 4px;
}

.workspace-date {
  font-size: 11px;
  color: #6b7280;
}

/* Main Content Styles */
.workspace-main {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.main-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #1c2333;
}

.header-info h2 {
  margin: 0 0 4px 0;
  font-size: 24px;
  font-weight: 600;
  color: #e6e9ef;
}

.project-count {
  font-size: 14px;
  font-weight: normal;
  color: #6b7280;
  margin-left: 8px;
}

.header-info p {
  margin: 0;
  color: #6b7280;
  font-size: 14px;
}

.workspace-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
}

.btn-secondary,
.btn-primary,
.create-project-btn {
  background: #2563eb;
  border: none;
  padding: 10px 16px;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;
}

.btn-secondary {
  background: #1f2937;
}

.btn-secondary:hover,
.btn-primary:hover,
.create-project-btn:hover {
  transform: translateY(-1px);
}

.btn-primary {
  background: #2563eb;
}

.btn-secondary.danger {
  background: #dc2626;
}

.modal-note {
  margin-top: 12px;
  color: #94a3b8;
  font-size: 13px;
}

.success {
  color: #4ade80;
  margin-top: 12px;
}

.error {
  color: #f87171;
  margin-top: 12px;
}

.members-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 12px;
}

.members-table th,
.members-table td {
  padding: 12px 10px;
  border-bottom: 1px solid #1c2333;
  font-size: 14px;
  color: #e2e9ef;
}

.members-table th {
  color: #94a3b8;
  text-align: left;
}

/* Projects Grid */
.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.project-card {
  background: #0d1117;
  border: 1px solid #1c2333;
  border-radius: 12px;
  padding: 16px;
  text-decoration: none;
  transition: all 0.2s;
  cursor: pointer;
}

.project-card:hover {
  transform: translateY(-2px);
  border-color: #2563eb;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.project-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.project-icon {
  width: 40px;
  height: 40px;
  background: #1e293b;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 18px;
  color: #60a5fa;
}

.project-status {
  font-size: 11px;
  padding: 4px 8px;
  border-radius: 4px;
  font-weight: 500;
}

.status-active {
  background: #10b98120;
  color: #10b981;
}

.status-completed {
  background: #3b82f620;
  color: #3b82f6;
}

.status-archived {
  background: #6b728020;
  color: #6b7280;
}

.project-name {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #e6e9ef;
}

.project-description {
  margin: 0 0 12px 0;
  font-size: 13px;
  color: #9ca3af;
  line-height: 1.4;
}

.project-footer {
  padding-top: 12px;
  border-top: 1px solid #1c2333;
}

.project-date {
  font-size: 11px;
  color: #6b7280;
}

/* Welcome State */
.welcome-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
}

.welcome-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.welcome-state h3 {
  margin: 0 0 8px 0;
  color: #e6e9ef;
  font-size: 20px;
}

.welcome-state p {
  color: #6b7280;
  margin: 0;
}

/* Loading & Empty States */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #6b7280;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #1c2333;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 12px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-state p {
  color: #6b7280;
  margin-bottom: 20px;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: #0d1117;
  border: 1px solid #1c2333;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  animation: slideIn 0.2s ease-out;
}

@keyframes slideIn {
  from {
    transform: translateY(-20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #1c2333;
}

.modal-header h3 {
  margin: 0;
  color: #e6e9ef;
  font-size: 18px;
}

.modal-close {
  background: none;
  border: none;
  color: #6b7280;
  font-size: 24px;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}

.modal-close:hover {
  background: #1c2333;
  color: #e6e9ef;
}

.modal-body {
  padding: 20px;
}

.modal-body label {
  display: block;
  margin-bottom: 8px;
  color: #e6e9ef;
  font-size: 14px;
  font-weight: 500;
}

.modal-body input {
  width: 100%;
  padding: 10px 12px;
  background: #0b0f1a;
  border: 1px solid #1c2333;
  border-radius: 6px;
  color: #e6e9ef;
  font-size: 14px;
}

.modal-body input:focus {
  outline: none;
  border-color: #2563eb;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #1c2333;
}

.btn-primary,
.btn-secondary {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-primary {
  background: #2563eb;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #1d4ed8;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-secondary {
  background: #1c2333;
  color: #e6e9ef;
}

.btn-secondary:hover {
  background: #2d3748;
}

/* Toast Error */
.toast-error {
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: #ef4444;
  color: white;
  padding: 12px 20px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  z-index: 1100;
}

.toast-error button {
  background: none;
  border: none;
  color: white;
  font-size: 20px;
  cursor: pointer;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Responsive */
@media (max-width: 768px) {
  .workspace-container {
    flex-direction: column;
  }

  .workspace-sidebar {
    width: 100%;
    height: auto;
    max-height: 300px;
  }

  .workspace-main {
    padding: 16px;
  }

  .projects-grid {
    grid-template-columns: 1fr;
  }

  .main-header {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
}
</style>
