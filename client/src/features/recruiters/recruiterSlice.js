import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../lib/axios'

export const previewFile = createAsyncThunk('recruiters/preview', async (formData, { rejectWithValue }) => {
  try { return await api.post('/recruiters/upload/preview', formData, { headers: { 'Content-Type': 'multipart/form-data' } }) }
  catch (e) { return rejectWithValue(e.message) }
})

export const saveRecruiters = createAsyncThunk('recruiters/save', async (payload, { rejectWithValue }) => {
  try { return await api.post('/recruiters', payload) }
  catch (e) { return rejectWithValue(e.message) }
})

export const fetchRecruiters = createAsyncThunk('recruiters/fetch', async (params = {}, { rejectWithValue }) => {
  try {
    const q = new URLSearchParams(params).toString()
    return await api.get(`/recruiters?${q}`)
  }
  catch (e) { return rejectWithValue(e.message) }
})

export const fetchRecruiterStats = createAsyncThunk('recruiters/stats', async (params = {}, { rejectWithValue }) => {
  try {
    const q = new URLSearchParams(params).toString()
    return await api.get(`/recruiters/stats?${q}`)
  }
  catch (e) { return rejectWithValue(e.message) }
})

export const deleteRecruiter = createAsyncThunk('recruiters/delete', async (id, { rejectWithValue }) => {
  try { await api.delete(`/recruiters/${id}`); return id }
  catch (e) { return rejectWithValue(e.message) }
})

const recruiterSlice = createSlice({
  name: 'recruiters',
  initialState: {
    list: [], pagination: null, stats: null,
    preview: null, previewStats: null,
    loading: false, saving: false, error: null,
  },
  reducers: {
    clearPreview(state) { state.preview = null; state.previewStats = null },
    clearError(state)   { state.error = null },
  },
  extraReducers: (builder) => {
    builder
      .addCase(previewFile.pending,  (state) => { state.loading = true; state.error = null; state.preview = null })
      .addCase(previewFile.rejected, (state, a) => { state.loading = false; state.error = a.payload })
      .addCase(previewFile.fulfilled, (state, a) => {
        state.loading = false
        state.preview = a.payload.data
        state.previewStats = a.payload.stats
      })
      .addCase(saveRecruiters.pending,  (state) => { state.saving = true })
      .addCase(saveRecruiters.rejected, (state, a) => { state.saving = false; state.error = a.payload })
      .addCase(saveRecruiters.fulfilled, (state) => { state.saving = false; state.preview = null })
      .addCase(fetchRecruiters.pending,  (state) => { state.loading = true })
      .addCase(fetchRecruiters.rejected, (state, a) => { state.loading = false; state.error = a.payload })
      .addCase(fetchRecruiters.fulfilled, (state, a) => {
        state.loading = false; state.list = a.payload.recruiters; state.pagination = a.payload.pagination
      })
      .addCase(fetchRecruiterStats.fulfilled, (state, a) => { state.stats = a.payload })
      .addCase(deleteRecruiter.fulfilled, (state, a) => {
        state.list = state.list.filter(r => r._id !== a.payload)
      })
  },
})

export const { clearPreview, clearError } = recruiterSlice.actions
export default recruiterSlice.reducer
