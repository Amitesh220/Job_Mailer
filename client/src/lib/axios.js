import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor — read token directly from localStorage to avoid circular imports
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('jm_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor — handle 401 via lazy store access
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (error.response?.status === 401) {
      // Lazy import breaks the circular dependency
      const { store } = await import('../app/store')
      const { logout } = await import('../features/auth/authSlice')
      store.dispatch(logout())
    }
    const message = error.response?.data?.error || error.message || 'Something went wrong'
    return Promise.reject(new Error(message))
  }
)

export default api
