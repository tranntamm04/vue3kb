<template>
  <section class="workspace-page">
    <aside class="workspace-sidebar">
      <div class="sidebar-top">
        <div>
          <p class="eyebrow">Workspace</p>
          <h2>{{ board.workspaces.length }} không gian</h2>
        </div>
        <button class="icon-btn" type="button" title="Tạo workspace" @click="openCreateWorkspace">+</button>
      </div>

      <div v-if="board.loading && !board.workspaces.length" class="loading-state compact">
        <div class="spinner" />
        <span>Đang tải workspace...</span>
      </div>

      <div v-else-if="board.workspaces.length === 0" class="empty-state compact">
        <strong>Chưa có workspace</strong>
        <button class="btn" type="button" @click="openCreateWorkspace">Tạo workspace</button>
      </div>

      <nav v-else class="workspace-list" aria-label="Danh sách workspace">
        <button
          v-for="workspace in board.workspaces"
          :key="workspace.id"
          :class="['workspace-item', { active: workspace.id === board.selectedWorkspaceId }]"
          type="button"
          @click="selectWorkspace(workspace.id)"
        >
          <span class="workspace-avatar">{{ initialOf(workspace.name) }}</span>
          <span class="workspace-copy">
            <strong>{{ workspace.name }}</strong>
            <small>{{ formatRelativeTime(workspace.createdAt) }}</small>
          </span>
        </button>
      </nav>
    </aside>

    <main class="workspace-main">
      <div v-if="!board.selectedWorkspaceId" class="welcome-state">
        <span class="welcome-mark">K</span>
        <h1>Chọn workspace để bắt đầu</h1>
        <p>Danh sách dự án, thành viên và lời mời sẽ hiển thị tại đây.</p>
      </div>

      <template v-else>
        <header class="main-header">
          <div>
            <p class="eyebrow">Đang làm việc trong</p>
            <h1>{{ currentWorkspace?.name || 'Workspace' }}</h1>
            <p class="header-subtitle">
              {{ board.projects.length }} dự án, vai trò {{ roleLabel(currentWorkspaceRole) }}
            </p>
          </div>

          <div class="main-actions">
            <button class="btn secondary" type="button" @click="openMembersModal">Thành viên</button>
            <button v-if="canManageWorkspace" class="btn secondary" type="button" @click="openInviteModal">Mời</button>
            <button v-if="canDeleteWorkspace" class="btn danger" type="button" @click="openDeleteWorkspaceConfirm">Xóa workspace</button>
            <button v-if="canManageWorkspace" class="btn" type="button" @click="openCreateProject">Dự án mới</button>
          </div>
        </header>

        <div v-if="board.loading && !board.projects.length" class="loading-state">
          <div class="spinner" />
          <span>Đang tải dự án...</span>
        </div>

        <div v-else-if="board.projects.length === 0" class="empty-state">
          <strong>Workspace này chưa có dự án</strong>
          <span>Tạo dự án đầu tiên để mở board Kanban.</span>
          <button v-if="canManageWorkspace" class="btn" type="button" @click="openCreateProject">Tạo dự án</button>
          <span v-else>Bạn có thể xem workspace này, nhưng chỉ owner hoặc admin mới tạo dự án.</span>
        </div>

        <div v-else class="projects-grid">
          <article v-for="project in board.projects" :key="project.id" class="project-card">
            <router-link :to="`/projects/${project.id}`" class="project-link">
              <div class="project-card-top">
                <span class="project-avatar">{{ initialOf(project.name) }}</span>
                <span :class="['status-pill', statusClass(project.status)]">{{ statusLabel(project.status) }}</span>
              </div>
              <h2>{{ project.name }}</h2>
              <p>Mở bảng công việc</p>
            </router-link>
            <div v-if="canManageWorkspace" class="project-actions">
              <button class="btn secondary" type="button" @click="openEditProject(project)">Sửa</button>
              <button
                v-if="project.status !== 'ARCHIVED'"
                class="btn secondary"
                type="button"
                @click="openArchiveProjectConfirm(project)"
              >
                Lưu trữ
              </button>
              <button class="btn danger" type="button" @click="openDeleteProjectConfirm(project)">Xóa</button>
            </div>
          </article>
        </div>
      </template>
    </main>

    <div v-if="showCreateWorkspaceModal" class="modal-overlay" @click.self="closeCreateWorkspace">
      <div class="modal">
        <div class="modal-header">
          <h3>Tạo workspace</h3>
          <button class="icon-btn" type="button" title="Đóng" @click="closeCreateWorkspace">x</button>
        </div>
        <form @submit.prevent="createWorkspace">
          <div class="modal-body">
            <label class="field">
              Tên workspace
              <input v-model="newWorkspace" type="text" placeholder="Ví dụ: Product Team" autofocus />
            </label>
          </div>
          <div class="modal-footer">
            <button class="btn secondary" type="button" @click="closeCreateWorkspace">Hủy</button>
            <button class="btn" type="submit" :disabled="!newWorkspace.trim()">Tạo</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showCreateProjectModal" class="modal-overlay" @click.self="closeCreateProject">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editingProject ? 'Sửa dự án' : 'Tạo dự án' }}</h3>
          <button class="icon-btn" type="button" title="Đóng" @click="closeCreateProject">x</button>
        </div>
        <form @submit.prevent="saveProject">
          <div class="modal-body">
            <label class="field">
              Tên dự án
              <input v-model="projectName" type="text" placeholder="Ví dụ: Website launch" autofocus />
            </label>
          </div>
          <div class="modal-footer">
            <button class="btn secondary" type="button" @click="closeCreateProject">Hủy</button>
            <button class="btn" type="submit" :disabled="!projectName.trim()">
              {{ editingProject ? 'Lưu' : 'Tạo' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showInviteModal" class="modal-overlay" @click.self="closeInviteModal">
      <div class="modal">
        <div class="modal-header">
          <h3>Mời thành viên</h3>
          <button class="icon-btn" type="button" title="Đóng" @click="closeInviteModal">x</button>
        </div>
        <form @submit.prevent="inviteMember">
          <div class="modal-body">
            <label class="field">
              Email
              <input v-model="inviteEmail" type="email" placeholder="name@company.com" autofocus />
            </label>
            <label class="field">
              Vai trò
              <select v-model="inviteRole">
                <option value="MEMBER">Thành viên</option>
                <option value="ADMIN">Quản trị</option>
                <option value="OWNER">Chủ sở hữu</option>
              </select>
            </label>
            <p v-if="inviteMessage" class="success">{{ inviteMessage }}</p>
            <div v-if="inviteLink" class="invite-link-box">
              <span>{{ inviteLink }}</span>
              <button class="btn secondary" type="button" @click="copyInviteLink">
                {{ inviteCopyMessage || 'Copy link' }}
              </button>
            </div>
            <p v-if="workspaceActionError" class="error">{{ workspaceActionError }}</p>
          </div>
          <div class="modal-footer">
            <button class="btn secondary" type="button" @click="closeInviteModal">Hủy</button>
            <button class="btn" type="submit" :disabled="inviteLoading || !inviteEmail.trim()">
              {{ inviteLoading ? 'Đang gửi...' : 'Gửi lời mời' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showMembersModal" class="modal-overlay" @click.self="showMembersModal = false">
      <div class="modal members-modal">
        <div class="modal-header">
          <h3>Thành viên workspace</h3>
          <button class="icon-btn" type="button" title="Đóng" @click="showMembersModal = false">x</button>
        </div>
        <div class="modal-body">
          <div v-if="membersLoading" class="loading-state compact">
            <div class="spinner" />
            <span>Đang tải thành viên...</span>
          </div>

          <div v-else-if="workspaceMembers.length === 0" class="empty-state compact">
            Chưa có thành viên nào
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
                <td>{{ roleLabel(member.role) }}</td>
              </tr>
            </tbody>
          </table>

          <p v-if="workspaceActionError" class="error">{{ workspaceActionError }}</p>
        </div>
      </div>
    </div>

    <ConfirmDialog
      :open="showDeleteWorkspaceConfirm"
      title="Xóa workspace?"
      message="Workspace, dự án và dữ liệu liên quan sẽ bị xóa. Hành động này không thể hoàn tác."
      confirm-label="Xóa workspace"
      loading-label="Đang xóa..."
      danger
      :loading="actionLoading"
      @cancel="closeDeleteWorkspaceConfirm"
      @confirm="confirmDeleteWorkspace"
    />

    <ConfirmDialog
      :open="confirmAction === 'archive-project'"
      title="Lưu trữ dự án?"
      message="Dự án được lưu trữ sẽ không cho phép tạo, sửa hoặc di chuyển task."
      confirm-label="Lưu trữ"
      loading-label="Đang lưu trữ..."
      :loading="actionLoading"
      @cancel="closeProjectConfirm"
      @confirm="confirmArchiveProject"
    />

    <ConfirmDialog
      :open="confirmAction === 'delete-project'"
      title="Xóa dự án?"
      message="Toàn bộ cột, task, bình luận và thông báo liên quan đến dự án này sẽ bị xóa."
      confirm-label="Xóa dự án"
      loading-label="Đang xóa..."
      danger
      :loading="actionLoading"
      @cancel="closeProjectConfirm"
      @confirm="confirmDeleteProject"
    />

    <div v-if="board.error" class="toast-error">
      <span>{{ board.error }}</span>
      <button type="button" @click="board.resetError()">x</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBoardStore } from '@/stores/board'
import { useAuthStore } from '@/stores/auth'
import { workspaceApi } from '@/services/api'
import { useNotificationStore } from '@/stores/notifications'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import type { Project, WorkspaceMember } from '@/types'

const board = useBoardStore()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const notifications = useNotificationStore()

const newWorkspace = ref('')
const projectName = ref('')
const editingProject = ref<Project | null>(null)
const pendingProject = ref<Project | null>(null)
const confirmAction = ref<'archive-project' | 'delete-project' | ''>('')
const showCreateWorkspaceModal = ref(false)
const showCreateProjectModal = ref(false)
const showInviteModal = ref(false)
const showMembersModal = ref(false)
const inviteEmail = ref('')
const inviteRole = ref('MEMBER')
const inviteMessage = ref('')
const inviteLink = ref('')
const inviteCopyMessage = ref('')
const inviteLoading = ref(false)
const workspaceActionError = ref('')
const workspaceMembers = ref<WorkspaceMember[]>([])
const membersLoading = ref(false)
const showDeleteWorkspaceConfirm = ref(false)
const actionLoading = ref(false)

const currentWorkspace = computed(() =>
  board.workspaces.find((workspace) => workspace.id === board.selectedWorkspaceId),
)

const currentMember = computed(() =>
  workspaceMembers.value.find((member) => member.username === auth.username),
)

const currentWorkspaceRole = computed(() => currentMember.value?.role ?? '')
const canManageWorkspace = computed(() => ['OWNER', 'ADMIN'].includes(currentWorkspaceRole.value))
const canDeleteWorkspace = computed(() => currentWorkspaceRole.value === 'OWNER')

onMounted(async () => {
  await board.loadWorkspaces()

  const requestedWorkspaceId = Number(route.query.workspaceId)
  const requestedWorkspace = board.workspaces.find((workspace) => workspace.id === requestedWorkspaceId)
  const fallbackWorkspace = requestedWorkspace ?? board.workspaces[0]

  if (fallbackWorkspace) {
    await selectWorkspace(fallbackWorkspace.id)
  } else if (board.selectedWorkspaceId) {
    await selectWorkspace(board.selectedWorkspaceId)
  }
})

function initialOf(name: string) {
  return name.trim().charAt(0).toUpperCase() || 'K'
}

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
  const diffDays = Math.floor((Date.now() - created.getTime()) / 86400000)

  if (diffDays <= 0) return 'Hôm nay'
  if (diffDays === 1) return 'Hôm qua'
  if (diffDays < 7) return `${diffDays} ngày trước`
  return formatDate(date)
}

function statusLabel(status: string) {
  const normalized = status?.toLowerCase()
  if (normalized === 'archived') return 'Đã lưu trữ'
  if (normalized === 'completed') return 'Hoàn thành'
  return 'Đang chạy'
}

function statusClass(status: string) {
  const normalized = status?.toLowerCase()
  if (normalized === 'archived') return 'archived'
  if (normalized === 'completed') return 'completed'
  return 'active'
}

async function selectWorkspace(workspaceId: number) {
  if (board.selectedWorkspaceId === workspaceId && board.projects.length && workspaceMembers.value.length) return

  await board.loadProjects(workspaceId)
  await loadWorkspaceMembers(workspaceId)
}

function openCreateWorkspace() {
  newWorkspace.value = ''
  showCreateWorkspaceModal.value = true
}

function closeCreateWorkspace() {
  showCreateWorkspaceModal.value = false
}

async function createWorkspace() {
  const workspace = await board.createWorkspace(newWorkspace.value)
  newWorkspace.value = ''
  showCreateWorkspaceModal.value = false

  if (workspace) {
    await selectWorkspace(workspace.id)
  }
}

function openCreateProject() {
  if (!canManageWorkspace.value) return
  editingProject.value = null
  projectName.value = ''
  showCreateProjectModal.value = true
}

function openEditProject(project: Project) {
  if (!canManageWorkspace.value) return
  editingProject.value = project
  projectName.value = project.name
  showCreateProjectModal.value = true
}

function closeCreateProject() {
  showCreateProjectModal.value = false
}

async function saveProject() {
  if (!board.selectedWorkspaceId || !canManageWorkspace.value) return

  if (editingProject.value) {
    await board.updateProject(editingProject.value.id, projectName.value)
    showCreateProjectModal.value = false
    return
  }

  const project = await board.createProject({ name: projectName.value, workspaceId: board.selectedWorkspaceId })
  if (!project) return

  projectName.value = ''
  showCreateProjectModal.value = false
  router.push(`/projects/${project.id}`)
}

function openInviteModal() {
  if (!canManageWorkspace.value) return

  inviteEmail.value = ''
  inviteRole.value = 'MEMBER'
  inviteMessage.value = ''
  inviteLink.value = ''
  inviteCopyMessage.value = ''
  workspaceActionError.value = ''
  showInviteModal.value = true
}

function closeInviteModal() {
  if (inviteLoading.value) return
  showInviteModal.value = false
}

async function inviteMember() {
  if (!inviteEmail.value.trim() || !board.selectedWorkspaceId) return

  workspaceActionError.value = ''
  inviteMessage.value = ''
  inviteLink.value = ''
  inviteCopyMessage.value = ''
  inviteLoading.value = true

  try {
    const response = await workspaceApi.inviteUser(board.selectedWorkspaceId, {
      email: inviteEmail.value.trim(),
      role: inviteRole.value,
    })

    inviteLink.value = response.inviteUrl
    inviteMessage.value = response.emailSent
      ? 'Lời mời đã được gửi qua email.'
      : 'Lời mời đã được tạo nhưng email chưa gửi được. Bạn có thể copy link bên dưới để gửi thủ công.'
    inviteEmail.value = ''
    inviteRole.value = 'MEMBER'
    await notifications.refreshNotifications()
  } catch (error) {
    workspaceActionError.value = error instanceof Error ? error.message : 'Không gửi được lời mời.'
  } finally {
    inviteLoading.value = false
  }
}

async function copyInviteLink() {
  if (!inviteLink.value) return

  await navigator.clipboard.writeText(inviteLink.value)
  inviteCopyMessage.value = 'Đã copy'
  window.setTimeout(() => {
    inviteCopyMessage.value = ''
  }, 1500)
}

async function openMembersModal() {
  if (!board.selectedWorkspaceId) return

  showMembersModal.value = true
  await loadWorkspaceMembers(board.selectedWorkspaceId)
}

async function loadWorkspaceMembers(workspaceId: number) {
  workspaceActionError.value = ''
  membersLoading.value = showMembersModal.value

  try {
    workspaceMembers.value = await workspaceApi.getMembers(workspaceId)
  } catch (error) {
    workspaceMembers.value = []
    workspaceActionError.value = error instanceof Error ? error.message : 'Không tải được thành viên.'
  } finally {
    membersLoading.value = false
  }
}

function roleLabel(role: string) {
  if (role === 'OWNER') return 'Chủ sở hữu'
  if (role === 'ADMIN') return 'Quản trị'
  if (role === 'MEMBER') return 'Thành viên'
  return 'đang tải'
}

function openDeleteWorkspaceConfirm() {
  if (!board.selectedWorkspaceId || !canDeleteWorkspace.value) return
  showDeleteWorkspaceConfirm.value = true
}

function closeDeleteWorkspaceConfirm() {
  if (actionLoading.value) return
  showDeleteWorkspaceConfirm.value = false
}

async function confirmDeleteWorkspace() {
  if (!board.selectedWorkspaceId || !canDeleteWorkspace.value) return

  actionLoading.value = true
  try {
    await board.deleteWorkspace(board.selectedWorkspaceId)
    showDeleteWorkspaceConfirm.value = false

    const firstWorkspace = board.workspaces[0]
    if (firstWorkspace) {
      await selectWorkspace(firstWorkspace.id)
    }
  } finally {
    actionLoading.value = false
  }
}

function openArchiveProjectConfirm(project: Project) {
  pendingProject.value = project
  confirmAction.value = 'archive-project'
}

function openDeleteProjectConfirm(project: Project) {
  pendingProject.value = project
  confirmAction.value = 'delete-project'
}

function closeProjectConfirm() {
  if (actionLoading.value) return
  pendingProject.value = null
  confirmAction.value = ''
}

async function confirmArchiveProject() {
  if (!pendingProject.value) return
  actionLoading.value = true
  try {
    await board.archiveProject(pendingProject.value.id)
    pendingProject.value = null
    confirmAction.value = ''
  } finally {
    actionLoading.value = false
  }
}

async function confirmDeleteProject() {
  if (!pendingProject.value) return
  actionLoading.value = true
  try {
    await board.deleteProject(pendingProject.value.id)
    pendingProject.value = null
    confirmAction.value = ''
  } finally {
    actionLoading.value = false
  }
}
</script>

<style scoped>
.workspace-page {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  min-height: calc(100vh - 58px);
}

.workspace-sidebar {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-right: 1px solid var(--border);
  background: var(--surface);
}

.sidebar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px;
  border-bottom: 1px solid var(--border);
}

.eyebrow {
  margin: 0 0 4px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

.sidebar-top h2,
.main-header h1 {
  margin: 0;
  color: var(--text-strong);
}

.sidebar-top h2 {
  font-size: 18px;
}

.workspace-list {
  display: grid;
  gap: 6px;
  padding: 12px;
  overflow: auto;
}

.workspace-item {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  text-align: left;
}

.workspace-item:hover,
.workspace-item.active {
  border-color: var(--border);
  background: var(--surface-soft);
}

.workspace-item.active {
  box-shadow: inset 3px 0 0 var(--accent);
}

.workspace-avatar,
.project-avatar,
.welcome-mark {
  display: inline-grid;
  place-items: center;
  border-radius: 8px;
  background: var(--accent);
  color: #fff;
  font-weight: 800;
}

.workspace-avatar,
.project-avatar {
  width: 40px;
  height: 40px;
}

.workspace-copy {
  display: grid;
  min-width: 0;
}

.workspace-copy strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.workspace-copy small,
.header-subtitle,
.project-card p {
  color: var(--muted);
}

.workspace-main {
  min-width: 0;
  padding: 24px;
  overflow: auto;
}

.main-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--border);
}

.main-header h1 {
  font-size: 28px;
}

.header-subtitle {
  margin: 6px 0 0;
}

.main-actions,
.project-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
  padding-top: 20px;
}

.project-card {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.project-card:hover {
  border-color: var(--accent);
  box-shadow: var(--shadow-md);
}

.project-link {
  display: grid;
  gap: 14px;
  color: var(--text);
}

.project-link:hover {
  text-decoration: none;
}

.project-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.project-card h2 {
  margin: 0;
  color: var(--text-strong);
  font-size: 18px;
}

.project-card p {
  margin: 0;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}

.status-pill.active {
  background: #dcfce7;
  color: var(--success);
}

.status-pill.completed {
  background: #dbeafe;
  color: var(--accent);
}

.status-pill.archived {
  background: var(--surface-muted);
  color: var(--muted);
}

.welcome-state {
  display: grid;
  place-items: center;
  align-content: center;
  min-height: calc(100vh - 130px);
  text-align: center;
}

.welcome-mark {
  width: 64px;
  height: 64px;
  margin-bottom: 16px;
  font-size: 24px;
}

.welcome-state h1 {
  margin: 0 0 8px;
}

.welcome-state p {
  margin: 0;
  color: var(--muted);
}

.compact {
  min-height: 120px;
  padding: 16px;
}

.members-modal {
  width: min(720px, 100%);
}

.invite-link-box {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-soft);
}

.invite-link-box span {
  overflow-wrap: anywhere;
  color: var(--text);
  font-size: 13px;
  line-height: 1.45;
}

.invite-link-box .btn {
  justify-self: start;
}

.members-table {
  width: 100%;
  border-collapse: collapse;
}

.members-table th,
.members-table td {
  padding: 12px 10px;
  border-bottom: 1px solid var(--border);
  text-align: left;
}

.members-table th {
  color: var(--muted);
  font-size: 12px;
  text-transform: uppercase;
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

@media (max-width: 860px) {
  .workspace-page {
    grid-template-columns: 1fr;
  }

  .workspace-sidebar {
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }

  .workspace-list {
    grid-auto-flow: column;
    grid-auto-columns: minmax(220px, 1fr);
    overflow-x: auto;
  }

  .main-header {
    display: grid;
  }

  .main-actions,
  .project-actions {
    justify-content: flex-start;
  }
}
</style>
