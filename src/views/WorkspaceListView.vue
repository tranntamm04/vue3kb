<template>
  <section class="workspace-page">
    <div class="workspace-panel">
      <div class="panel-header">
        <div>
          <h2>Workspaces của tôi</h2>
          <p>Quản lý nhiều không gian làm việc và dự án Kanban.</p>
        </div>

        <form class="panel-form" @submit.prevent="createWorkspace">
          <input v-model="newWorkspace" placeholder="Tên workspace mới" />
          <button type="submit" class="button button-primary">Tạo workspace</button>
        </form>
      </div>

      <div class="workspace-list">
        <button
          v-for="workspace in board.workspaces"
          :key="workspace.id"
          type="button"
          :class="['workspace-item', { active: workspace.id === board.selectedWorkspaceId } ]"
          @click="selectWorkspace(workspace.id)"
        >
          <span>{{ workspace.name }}</span>
          <small>{{ new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(workspace.createdAt)) }}</small>
        </button>
      </div>

      <div v-if="board.selectedWorkspaceId" class="project-panel">
        <div class="panel-header nested">
          <div>
            <h3>Dự án trong workspace</h3>
            <p>Chọn dự án để xem bảng Kanban.</p>
          </div>
          <form class="panel-form" @submit.prevent="createProject">
            <input v-model="newProject" placeholder="Tên dự án mới" />
            <button class="button button-primary">Tạo dự án</button>
          </form>
        </div>

        <div class="project-list">
          <router-link
            v-for="project in board.projects"
            :key="project.id"
            :to="`/projects/${project.id}`"
            class="project-card"
          >
            <h4>{{ project.name }}</h4>
            <p>Trạng thái: {{ project.status }}</p>
          </router-link>
        </div>
      </div>

      <p class="error" v-if="board.error">{{ board.error }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useBoardStore } from '@/stores/board'

const board = useBoardStore()
const newWorkspace = ref('')
const newProject = ref('')

onMounted(async () => {
  await board.loadWorkspaces()

  const firstWorkspace = board.workspaces[0]

  if (firstWorkspace && !board.selectedWorkspaceId) {
    await board.loadProjects(firstWorkspace.id)
  }
})

async function selectWorkspace(workspaceId: number) {
  await board.loadProjects(workspaceId)
  newProject.value = ''
}

async function createWorkspace() {
  if (!newWorkspace.value.trim()) return
  await board.createWorkspace(newWorkspace.value)
  newWorkspace.value = ''
}

async function createProject() {
  if (!newProject.value.trim()) return
  await board.createProject(newProject.value)
  newProject.value = ''
}
</script>

<style scoped>
.workspace-page {
  display: flex;
  justify-content: center;
}

.workspace-panel {
  width: min(1100px, 100%);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.panel-header.nested {
  flex-direction: column;
  align-items: stretch;
}

.panel-header h2,
.panel-header h3 {
  margin: 0;
}

.panel-form {
  display: flex;
  gap: 0.85rem;
  flex-wrap: wrap;
}

input {
  min-width: 220px;
  flex: 1;
  border: 1px solid #334155;
  background: #0f172a;
  color: #e2e8f0;
  padding: 0.85rem 1rem;
  border-radius: 0.85rem;
}

.button-primary {
  background: #2563eb;
  color: white;
  border: none;
  padding: 0.9rem 1.1rem;
  border-radius: 0.85rem;
  cursor: pointer;
}

.workspace-list {
  display: grid;
  gap: 0.95rem;
}

.workspace-item {
  width: 100%;
  text-align: left;
  border: 1px solid #334155;
  background: #020617;
  padding: 1rem 1.1rem;
  border-radius: 1rem;
  color: #e2e8f0;
  cursor: pointer;
}

.workspace-item.active {
  border-color: #2563eb;
  background: #0b1121;
}

.workspace-item small {
  display: block;
  margin-top: 0.4rem;
  color: #94a3b8;
}

.project-panel {
  background: #08132a;
  border: 1px solid #334155;
  padding: 1.25rem;
  border-radius: 1rem;
}

.project-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.project-card {
  display: block;
  padding: 1rem;
  border-radius: 1rem;
  background: #0f172a;
  border: 1px solid #334155;
  color: #e2e8f0;
  text-decoration: none;
}

.project-card:hover {
  border-color: #38bdf8;
}

.project-card h4 {
  margin: 0 0 0.5rem;
}

.error {
  color: #f87171;
  margin-top: 0.5rem;
}
</style>
