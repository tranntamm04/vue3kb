import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import LoginView from '@/views/LoginView.vue'
import RegisterView from '@/views/RegisterView.vue'
import WorkspaceListView from '@/views/WorkspaceListView.vue'
import ProjectBoardView from '@/views/ProjectBoardView.vue'
import ForgotPasswordView from '@/views/ForgotPasswordView.vue'
import ResetPasswordView from '@/views/ResetPasswordView.vue'
import AcceptInviteView from '@/views/AcceptInviteView.vue'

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
  const isAuthenticated = auth.isAuthenticated

  if (to.meta.requiresAuth && !isAuthenticated) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if ((to.path === '/login' || to.path === '/register') && isAuthenticated) {
    return '/workspaces'
  }
})

export default router
