import { defineStore } from 'pinia'
import type { JwtResponse, LoginRequest, RegisterRequest } from '@/types'
import { authApi } from '@/services/api'
import { clearSessionStorage, setSession } from '@/services/session'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('kanban_token') as string | null,
    username: localStorage.getItem('kanban_username') as string | null,
    error: '' as string,
    loading: false as boolean,
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.token),
  },

  actions: {
    setSession(data: JwtResponse) {
      this.token = data.token
      this.username = data.username
      setSession(data.token, data.username)
    },

    clearSession() {
      this.token = null
      this.username = null
      clearSessionStorage()
    },

    async login(payload: LoginRequest) {
      this.loading = true
      this.error = ''
      try {
        const response = await authApi.login(payload)
        this.setSession(response)
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Đăng nhập thất bại.'
        throw error
      } finally {
        this.loading = false
      }
    },

    async register(payload: RegisterRequest) {
      this.loading = true
      this.error = ''
      try {
        await authApi.register(payload)
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Đăng ký thất bại.'
        throw error
      } finally {
        this.loading = false
      }
    },
  },
})
