import { defineStore } from 'pinia'
import type { Column, Project, Task, Workspace } from '@/types'
import { columnApi, projectApi, taskApi, workspaceApi } from '@/services/api'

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

  actions: {
    resetError() {
      this.error = ''
    },

    async loadWorkspaces() {
      this.loading = true
      this.resetError()
      try {
        this.workspaces = await workspaceApi.getWorkspaces()
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không tải được workspace.'
      } finally {
        this.loading = false
      }
    },

    async createWorkspace(name: string) {
      if (!name.trim()) return
      this.loading = true
      this.resetError()
      try {
        const workspace = await workspaceApi.createWorkspace({ name: name.trim() })
        this.workspaces.push(workspace)
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không tạo được workspace.'
      } finally {
        this.loading = false
      }
    },

    async deleteWorkspace(workspaceId: number) {
      this.loading = true
      this.resetError()
      try {
        await workspaceApi.deleteWorkspace(workspaceId)
        this.workspaces = this.workspaces.filter((workspace) => workspace.id !== workspaceId)
        if (this.selectedWorkspaceId === workspaceId) {
          this.selectedWorkspaceId = null
          this.projects = []
          this.selectedProject = null
          this.columns = []
          this.tasksByColumn = {}
        }
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không xóa được workspace.'
      } finally {
        this.loading = false
      }
    },

    async loadProjects(workspaceId: number) {
      this.loading = true
      this.resetError()
      this.selectedWorkspaceId = workspaceId
      try {
        this.projects = await projectApi.getProjects(workspaceId)
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không tải được dự án.'
      } finally {
        this.loading = false
      }
    },

    async createProject(payload: { name: string; workspaceId: number }) {
      if (!payload.name.trim()) return

      this.loading = true
      this.resetError()

      try {
        const project = await projectApi.createProject(payload.workspaceId, {
          name: payload.name.trim(),
        })

        this.projects.push(project)
        this.selectedWorkspaceId = payload.workspaceId
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không tạo được dự án.'
      } finally {
        this.loading = false
      }
    },

    async loadBoard(projectId: number) {
      this.loading = true
      this.resetError()
      try {
        this.selectedProject = await projectApi.getProject(projectId)
        this.columns = await columnApi.getColumns(projectId)
        this.tasksByColumn = {}

        await Promise.all(
          this.columns.map(async (column) => {
            this.tasksByColumn[column.id] = await taskApi.getTasks(column.id)
          }),
        )
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không tải được bảng.'
      } finally {
        this.loading = false
      }
    },

    async createColumn(name: string) {
      if (!name.trim() || !this.selectedProject) return
      this.loading = true
      this.resetError()
      try {
        const column = await columnApi.createColumn(this.selectedProject.id, {
          name: name.trim(),
        })
        this.columns.push(column)
        this.tasksByColumn[column.id] = []
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không tạo được cột.'
      } finally {
        this.loading = false
      }
    },

    async createTask(
      columnId: number,
      task: { title: string; description?: string; dueDate?: string | null },
    ) {
      if (!task.title.trim()) return
      this.loading = true
      this.resetError()
      try {
        const payload = {
          title: task.title.trim(),
          description: task.description?.trim() || '',
          dueDate: task.dueDate || null,
        }
        const created = await taskApi.createTask(columnId, payload)
        this.tasksByColumn[columnId] = [...(this.tasksByColumn[columnId] ?? []), created]
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không tạo được task.'
      } finally {
        this.loading = false
      }
    },

    async moveTask(taskId: number, targetColumnId: number, newPosition: number) {
      this.loading = true
      this.resetError()
      try {
        await taskApi.moveTask(taskId, { targetColumnId, newPosition })
        if (this.selectedProject) {
          await this.loadBoard(this.selectedProject.id)
        }
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không di chuyển được task.'
      } finally {
        this.loading = false
      }
    },

    async deleteTask(taskId: number, columnId: number) {
      this.loading = true
      this.resetError()
      try {
        await taskApi.deleteTask(taskId)
        this.tasksByColumn[columnId] = (this.tasksByColumn[columnId] ?? []).filter(
          (task) => task.id !== taskId,
        )
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không xóa được task.'
      } finally {
        this.loading = false
      }
    },

    async deleteColumn(columnId: number) {
      this.loading = true
      this.resetError()
      try {
        await columnApi.deleteColumn(columnId)
        this.columns = this.columns.filter((column) => column.id !== columnId)
        delete this.tasksByColumn[columnId]
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không xóa được cột.'
      } finally {
        this.loading = false
      }
    },

    async reorderColumn(columnId: number, position: number) {
      this.loading = true
      this.resetError()
      try {
        await columnApi.reorderColumn(columnId, position)
        if (this.selectedProject) {
          await this.loadBoard(this.selectedProject.id)
        }
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Không sắp xếp được cột.'
      } finally {
        this.loading = false
      }
    },
  },
})
