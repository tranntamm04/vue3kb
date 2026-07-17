import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const LoginView = () => import('@/views/LoginView.vue')
const RegisterView = () => import('@/views/RegisterView.vue')
const WorkspaceListView = () => import('@/views/WorkspaceListView.vue')
const ProjectBoardView = () => import('@/views/ProjectBoardView.vue')
const ForgotPasswordView = () => import('@/views/ForgotPasswordView.vue')
const ResetPasswordView = () => import('@/views/ResetPasswordView.vue')
const AcceptInviteView = () => import('@/views/AcceptInviteView.vue')

const routes = [
  { path: '/', redirect: '/workspaces' },
  { path: '/login', component: LoginView },
  { path: '/register', component: RegisterView },
  { path: '/forgot-password', component: ForgotPasswordView },
  { path: '/reset-password', component: ResetPasswordView },
  { path: '/accept-invite', component: AcceptInviteView, meta: { requiresAuth: true } },
  { path: '/workspaces', component: WorkspaceListView, meta: { requiresAuth: true } },
  { path: '/projects/:projectId', component: ProjectBoardView, meta: { requiresAuth: true } },
  { path: '/:pathMatch(.*)*', redirect: '/workspaces' },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  const ui = useUiStore()

  ui.beginRoute()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if ((to.path === '/login' || to.path === '/register') && auth.isAuthenticated) {
    return '/workspaces'
  }
})

router.afterEach(() => {
  useUiStore().endRoute()
})

router.onError(() => {
  useUiStore().endRoute()
})

export default router
