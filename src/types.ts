export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  password: string
  email: string
}

export interface JwtResponse {
  token: string
  username: string
}

export interface Workspace {
  id: number
  name: string
  createdBy: string
  createdAt: string
}

export interface Project {
  id: number
  name: string
  status: string
  workspaceId: number
}

export interface Column {
  id: number
  name: string
  position: number
  projectId: number
}

export interface Task {
  id: number
  title: string
  description?: string
  status: string
  position: number
  columnId: number
  assigneeId?: number | null
  createdById?: number | null
  dueDate?: string | null
}

export interface ProjectRequest {
  name: string
}

export interface WorkspaceRequest {
  name: string
}

export interface ColumnRequest {
  name: string
}

export interface TaskRequest {
  title: string
  description?: string
  dueDate?: string | null
  assigneeId?: number | null
}

export interface TaskMoveRequest {
  targetColumnId: number
  newPosition: number
}

export interface InviteRequest {
  email: string
  role: string
}

export interface InviteResponse {
  email: string
  role: string
  inviteUrl: string
  emailSent: boolean
}

export interface WorkspaceMember {
  id: number
  username: string
  email: string
  role: string
}

export interface Notification {
  id: number
  message: string
  isRead: boolean
  createdAt: string
  taskId?: number | null
  workspaceId?: number | null
}

export interface Comment {
  id: number
  content: string
  taskId: number
  username: string
  createdAt: string
}

export interface CommentRequest {
  content: string
}
