import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', {
  state: () => ({
    pendingRequests: 0,
    routeLoading: false,
    loadingLabel: 'Đang tải dữ liệu...',
  }),

  getters: {
    isLoading: (state) => state.pendingRequests > 0 || state.routeLoading,
  },

  actions: {
    beginRequest(label = 'Đang tải dữ liệu...') {
      this.loadingLabel = label
      this.pendingRequests += 1
    },

    endRequest() {
      this.pendingRequests = Math.max(0, this.pendingRequests - 1)
    },

    beginRoute(label = 'Đang chuyển trang...') {
      this.loadingLabel = label
      this.routeLoading = true
    },

    endRoute() {
      this.routeLoading = false
    },
  },
})