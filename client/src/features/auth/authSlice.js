import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../lib/axios'

const token = localStorage.getItem('jm_token')
const user  = JSON.parse(localStorage.getItem('jm_user') || 'null')

export const signup = createAsyncThunk('auth/signup', async (data, { rejectWithValue }) => {
  try { return await api.post('/auth/signup', data) }
  catch (e) { return rejectWithValue(e.message) }
})

export const login = createAsyncThunk('auth/login', async (data, { rejectWithValue }) => {
  try { return await api.post('/auth/login', data) }
  catch (e) { return rejectWithValue(e.message) }
})

export const getMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try { return await api.get('/auth/me') }
  catch (e) { return rejectWithValue(e.message) }
})

export const updateProfile = createAsyncThunk('auth/updateProfile', async (data, { rejectWithValue }) => {
  try { return await api.put('/auth/profile', data) }
  catch (e) { return rejectWithValue(e.message) }
})

export const saveEmailConfig = createAsyncThunk('auth/emailConfig', async (data, { rejectWithValue }) => {
  try { return await api.put('/auth/email-config', data) }
  catch (e) { return rejectWithValue(e.message) }
})

export const changePassword = createAsyncThunk('auth/changePassword', async (data, { rejectWithValue }) => {
  try { return await api.put('/auth/change-password', data) }
  catch (e) { return rejectWithValue(e.message) }
})

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user:    user,
    token:   token,
    loading: false,
    error:   null,
    initialized: !!token,
  },
  reducers: {
    logout(state) {
      state.user  = null
      state.token = null
      state.error = null
      localStorage.removeItem('jm_token')
      localStorage.removeItem('jm_user')
    },
    clearError(state) { state.error = null },
  },
  extraReducers: (builder) => {
    const pending  = (state) => { state.loading = true; state.error = null }
    const rejected = (state, action) => { state.loading = false; state.error = action.payload }

    const setAuth = (state, action) => {
      state.loading = false
      state.token   = action.payload.token
      state.user    = action.payload.user
      localStorage.setItem('jm_token', action.payload.token)
      localStorage.setItem('jm_user',  JSON.stringify(action.payload.user))
    }

    builder
      .addCase(signup.pending,  pending)
      .addCase(signup.rejected, rejected)
      .addCase(signup.fulfilled, setAuth)
      .addCase(login.pending,  pending)
      .addCase(login.rejected, rejected)
      .addCase(login.fulfilled, setAuth)
      .addCase(getMe.fulfilled, (state, action) => {
        state.user = action.payload.user
        state.initialized = true
        localStorage.setItem('jm_user', JSON.stringify(action.payload.user))
      })
      .addCase(getMe.rejected, (state) => { state.initialized = true })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload.user
        localStorage.setItem('jm_user', JSON.stringify(action.payload.user))
      })
      .addCase(saveEmailConfig.fulfilled, (state, action) => {
        state.user = action.payload.user
        localStorage.setItem('jm_user', JSON.stringify(action.payload.user))
      })
  },
})

export const { logout, clearError } = authSlice.actions
export default authSlice.reducer
