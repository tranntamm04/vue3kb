import type {
  Column,
  ColumnRequest,
  Comment,
  CommentRequest,
  InviteRequest,
  InviteResponse,
  JwtResponse,
  LoginRequest,
  Notification,
  Project,
  ProjectRequest,
  RegisterRequest,
  Task,
  TaskMoveRequest,
  TaskRequest,
  Workspace,
  WorkspaceMember,
  WorkspaceRequest,
} from '@/types'
import { useUiStore } from '@/stores/ui'
import { clearSessionStorage, getToken, redirectToLogin } from '@/services/session'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''
const AUTH_EXPIRED_STATUSES = new Set([401, 403])

export class ApiError extends Error {
  code: string
  status: number

  constructor(code: string, message: string, status: number) {
    super(message)
    this.code = code
    this.status = status
  }
}

function expireSession() {
  clearSessionStorage()
  redirectToLogin()
}

async function readError(response: Response, contentType: string | null) {
  if (contentType?.includes('application/json')) {
    const errorData = await response.json()
    return new ApiError(
      errorData.code ?? 'UNKNOWN',
      errorData.message ?? 'Đã có lỗi xảy ra',
      response.status,
    )
  }

  return new ApiError('NETWORK_ERROR', await response.text(), response.status)
}

async function request<T>(path: string, options: RequestInit = {}) {
  const ui = useUiStore()
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...Object.fromEntries(new Headers(options.headers ?? {}).entries()),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  ui.beginRequest()

  try {
    const response = await fetch(`${BASE_URL}${path}`, { ...options, headers })
    const contentType = response.headers.get('content-type')

    if (!response.ok) {
      const error = await readError(response, contentType)

      if (AUTH_EXPIRED_STATUSES.has(response.status) && token) {
        expireSession()
      }

      throw error
    }

    if (
      response.status === 204 ||
      response.status === 201 ||
      !contentType?.includes('application/json')
    ) {
      return null as T
    }

    return response.json() as Promise<T>
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }

    throw new ApiError('NETWORK_ERROR', 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.', 0)
  } finally {
    ui.endRequest()
  }
}

export const authApi = {
  login(requestBody: LoginRequest) {
    return request<JwtResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  register(requestBody: RegisterRequest) {
    return request<void>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  forgotPassword(requestBody: { email: string }) {
    return request<void>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  resetPassword(requestBody: { email: string; otp: string; newPassword: string }) {
    return request<void>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  acceptInvite(token: string) {
    return request<void>(`/api/auth/accept-invite?token=${encodeURIComponent(token)}`, {
      method: 'POST',
    })
  },
}

export const workspaceApi = {
  getWorkspaces() {
    return request<Workspace[]>('/api/workspaces')
  },
  createWorkspace(requestBody: WorkspaceRequest) {
    return request<Workspace>('/api/workspaces', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  deleteWorkspace(workspaceId: number) {
    return request<void>(`/api/workspaces/${workspaceId}`, {
      method: 'DELETE',
    })
  },
  inviteUser(workspaceId: number, requestBody: InviteRequest) {
    return request<InviteResponse>(`/api/workspaces/${workspaceId}/invite`, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  getMembers(workspaceId: number) {
    return request<WorkspaceMember[]>(`/api/workspaces/${workspaceId}/members`)
  },
}

export const projectApi = {
  getProjects(workspaceId: number) {
    return request<Project[]>(`/api/projects?workspaceId=${workspaceId}`)
  },
  getProject(projectId: number) {
    return request<Project>(`/api/projects/${projectId}`)
  },
  createProject(workspaceId: number, requestBody: ProjectRequest) {
    return request<Project>(`/api/projects?workspaceId=${workspaceId}`, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  updateProject(projectId: number, requestBody: ProjectRequest) {
    return request<Project>(`/api/projects/${projectId}`, {
      method: 'PUT',
      body: JSON.stringify(requestBody),
    })
  },
  deleteProject(projectId: number) {
    return request<void>(`/api/projects/${projectId}`, {
      method: 'DELETE',
    })
  },
  archiveProject(projectId: number) {
    return request<void>(`/api/projects/${projectId}/archive`, {
      method: 'PUT',
    })
  },
}

export const columnApi = {
  getColumns(projectId: number) {
    return request<Column[]>(`/api/columns?projectId=${projectId}`)
  },
  createColumn(projectId: number, requestBody: ColumnRequest) {
    return request<Column>(`/api/columns?projectId=${projectId}`, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  updateColumn(columnId: number, requestBody: ColumnRequest) {
    return request<Column>(`/api/columns/${columnId}`, {
      method: 'PUT',
      body: JSON.stringify(requestBody),
    })
  },
  deleteColumn(columnId: number) {
    return request<void>(`/api/columns/${columnId}`, {
      method: 'DELETE',
    })
  },
  reorderColumn(columnId: number, position: number) {
    return request<void>(`/api/columns/${columnId}/reorder?position=${position}`, {
      method: 'PUT',
    })
  },
}

export const taskApi = {
  getTasks(columnId: number) {
    return request<Task[]>(`/api/tasks?columnId=${columnId}`)
  },
  createTask(columnId: number, requestBody: TaskRequest) {
    return request<Task>(`/api/tasks?columnId=${columnId}`, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  updateTask(taskId: number, requestBody: TaskRequest) {
    return request<Task>(`/api/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(requestBody),
    })
  },
  deleteTask(taskId: number) {
    return request<void>(`/api/tasks/${taskId}`, {
      method: 'DELETE',
    })
  },
  moveTask(taskId: number, requestBody: TaskMoveRequest) {
    return request<Task>(`/api/tasks/${taskId}/move`, {
      method: 'PUT',
      body: JSON.stringify(requestBody),
    })
  },
}

export const notificationApi = {
  getNotifications() {
    return request<Notification[]>('/api/notifications')
  },
  markAsRead(notificationId: number) {
    return request<void>(`/api/notifications/${notificationId}/read`, {
      method: 'PUT',
    })
  },
}

export const commentApi = {
  getComments(taskId: number) {
    return request<Comment[]>(`/api/comments?taskId=${taskId}`)
  },
  createComment(taskId: number, requestBody: CommentRequest) {
    return request<Comment>(`/api/comments?taskId=${taskId}`, {
      method: 'POST',
      body: JSON.stringify(requestBody),
    })
  },
  deleteComment(commentId: number) {
    return request<void>(`/api/comments/${commentId}`, {
      method: 'DELETE',
    })
  },
}


