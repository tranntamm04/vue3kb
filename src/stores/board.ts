import { defineStore } from 'pinia'
import type { Column, Project, Task, TaskRequest, Workspace } from '@/types'
import { columnApi, projectApi, taskApi, workspaceApi } from '@/services/api'

type NewTaskPayload = {
  title: string
  description?: string
  dueDate?: string | null
  assigneeId?: number | null
}

export const useBoardStore = defineStore('board', {
  state: () => ({
    workspaces: [] as Workspace[],
    selectedWorkspaceId: null as number | null,
    projects: [] as Project[],
    selectedProject: null as Project | null,
    columns: [] as Column[],
    tasksByColumn: {} as Record<number, Task[]>,
    loading: false as boolean,
    error: '' as string,
  }),

  getters: {
    totalTasks: (state) =>
      Object.values(state.tasksByColumn).reduce((total, tasks) => total + tasks.length, 0),
  },

  actions: {
    resetError() {
      this.error = ''
    },

    resetBoard() {
      this.selectedProject = null
      this.columns = []
      this.tasksByColumn = {}
    },

    setError(error: unknown, fallbackMessage: string) {
      this.error = error instanceof Error ? error.message : fallbackMessage
    },

    async run<T>(action: () => Promise<T>, fallbackMessage: string) {
      this.loading = true
      this.resetError()

      try {
        return await action()
      } catch (error) {
        this.setError(error, fallbackMessage)
        throw error
      } finally {
        this.loading = false
      }
    },

    async loadWorkspaces() {
      return this.run(async () => {
        this.workspaces = await workspaceApi.getWorkspaces()
        return this.workspaces
      }, 'Không tải được workspace.')
    },

    async createWorkspace(name: string) {
      const trimmedName = name.trim()
      if (!trimmedName) return null

      return this.run(async () => {
        const workspace = await workspaceApi.createWorkspace({ name: trimmedName })
        this.workspaces = [...this.workspaces, workspace]
        return workspace
      }, 'Không tạo được workspace.')
    },

    async deleteWorkspace(workspaceId: number) {
      return this.run(async () => {
        await workspaceApi.deleteWorkspace(workspaceId)
        this.workspaces = this.workspaces.filter((workspace) => workspace.id !== workspaceId)

        if (this.selectedWorkspaceId === workspaceId) {
          this.selectedWorkspaceId = null
          this.projects = []
          this.resetBoard()
        }
      }, 'Không xóa được workspace.')
    },

    async loadProjects(workspaceId: number) {
      return this.run(async () => {
        this.selectedWorkspaceId = workspaceId
        this.projects = await projectApi.getProjects(workspaceId)
        this.resetBoard()
        return this.projects
      }, 'Không tải được dự án.')
    },

    async createProject(payload: { name: string; workspaceId: number }) {
      const trimmedName = payload.name.trim()
      if (!trimmedName) return null

      return this.run(async () => {
        const project = await projectApi.createProject(payload.workspaceId, { name: trimmedName })
        this.projects = [project, ...this.projects]
        this.selectedWorkspaceId = payload.workspaceId
        return project
      }, 'Không tạo được dự án.')
    },

    async updateProject(projectId: number, name: string) {
      const trimmedName = name.trim()
      if (!trimmedName) return null

      return this.run(async () => {
        const updated = await projectApi.updateProject(projectId, { name: trimmedName })
        this.projects = this.projects.map((project) => (project.id === projectId ? updated : project))
        if (this.selectedProject?.id === projectId) {
          this.selectedProject = updated
        }
        return updated
      }, 'Không cập nhật được dự án.')
    },

    async archiveProject(projectId: number) {
      return this.run(async () => {
        await projectApi.archiveProject(projectId)
        this.projects = this.projects.map((project) =>
          project.id === projectId ? { ...project, status: 'ARCHIVED' } : project,
        )
        if (this.selectedProject?.id === projectId) {
          this.selectedProject = { ...this.selectedProject, status: 'ARCHIVED' }
        }
      }, 'Không lưu trữ được dự án.')
    },

    async deleteProject(projectId: number) {
      return this.run(async () => {
        await projectApi.deleteProject(projectId)
        this.projects = this.projects.filter((project) => project.id !== projectId)
        if (this.selectedProject?.id === projectId) {
          this.resetBoard()
        }
      }, 'Không xóa được dự án.')
    },

    async loadBoard(projectId: number) {
      return this.run(async () => {
        const [project, columns] = await Promise.all([
          projectApi.getProject(projectId),
          columnApi.getColumns(projectId),
        ])

        const taskEntries = await Promise.all(
          columns.map(async (column) => [column.id, await taskApi.getTasks(column.id)] as const),
        )

        this.selectedProject = project
        this.columns = columns
        this.tasksByColumn = Object.fromEntries(taskEntries)
        return project
      }, 'Không tải được bảng.')
    },

    async createColumn(name: string) {
      const trimmedName = name.trim()
      if (!trimmedName || !this.selectedProject) return null

      return this.run(async () => {
        const column = await columnApi.createColumn(this.selectedProject!.id, { name: trimmedName })
        this.columns = [...this.columns, column]
        this.tasksByColumn = { ...this.tasksByColumn, [column.id]: [] }
        return column
      }, 'Không tạo được cột.')
    },

    async createTask(columnId: number, task: NewTaskPayload) {
      const trimmedTitle = task.title.trim()
      if (!trimmedTitle) return null

      return this.run(async () => {
        const created = await taskApi.createTask(columnId, {
          title: trimmedTitle,
          description: task.description?.trim() || '',
          dueDate: normalizeDueDate(task.dueDate),
          assigneeId: task.assigneeId ?? null,
        })

        this.tasksByColumn[columnId] = [...(this.tasksByColumn[columnId] ?? []), created]
        return created
      }, 'Không tạo được task.')
    },

    async updateTask(taskId: number, columnId: number, payload: TaskRequest) {
      return this.run(async () => {
        const updated = await taskApi.updateTask(taskId, {
          ...payload,
          title: payload.title.trim(),
          description: payload.description?.trim() || '',
          dueDate: normalizeDueDate(payload.dueDate),
          assigneeId: payload.assigneeId ?? null,
        })

        this.tasksByColumn[columnId] = (this.tasksByColumn[columnId] ?? []).map((task) =>
          task.id === taskId ? updated : task,
        )

        return updated
      }, 'Không cập nhật được task.')
    },

    async moveTask(taskId: number, targetColumnId: number, newPosition: number) {
      return this.run(async () => {
        const moved = await taskApi.moveTask(taskId, { targetColumnId, newPosition })

        if (this.selectedProject) {
          await this.loadBoard(this.selectedProject.id)
        }

        return moved
      }, 'Không di chuyển được task.')
    },

    async deleteTask(taskId: number, columnId: number) {
      return this.run(async () => {
        await taskApi.deleteTask(taskId)
        this.tasksByColumn[columnId] = (this.tasksByColumn[columnId] ?? []).filter(
          (task) => task.id !== taskId,
        )
      }, 'Không xóa được task.')
    },

    async deleteColumn(columnId: number) {
      return this.run(async () => {
        await columnApi.deleteColumn(columnId)
        this.columns = this.columns.filter((column) => column.id !== columnId)
        const { [columnId]: _deletedColumn, ...remainingTasks } = this.tasksByColumn
        this.tasksByColumn = remainingTasks
      }, 'Không xóa được cột.')
    },

    async reorderColumn(columnId: number, position: number) {
      return this.run(async () => {
        await columnApi.reorderColumn(columnId, position)

        if (this.selectedProject) {
          await this.loadBoard(this.selectedProject.id)
        }
      }, 'Không sắp xếp được cột.')
    },
  },
})

function normalizeDueDate(value?: string | null) {
  if (!value) return null
  if (value.includes('T')) return value
  return `${value}T23:59:00`
}
