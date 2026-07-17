export const TOKEN_KEY = 'kanban_token'
export const USERNAME_KEY = 'kanban_username'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setSession(token: string, username: string) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USERNAME_KEY, username)
}

export function clearSessionStorage() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USERNAME_KEY)
}

export function redirectToLogin() {
  if (window.location.pathname === '/login') return

  const redirect = `${window.location.pathname}${window.location.search}`
  window.location.assign(`/login?redirect=${encodeURIComponent(redirect)}`)
}
