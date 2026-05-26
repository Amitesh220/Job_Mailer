import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../lib/axios'

export const fetchCampaigns = createAsyncThunk('campaigns/fetch', async (params = {}, { rejectWithValue }) => {
  try {
    const q = new URLSearchParams(params).toString()
    return await api.get(`/campaigns?${q}`)
  }
  catch (e) { return rejectWithValue(e.message) }
})

export const fetchCampaign = createAsyncThunk('campaigns/fetchOne', async (id, { rejectWithValue }) => {
  try { return await api.get(`/campaigns/${id}`) }
  catch (e) { return rejectWithValue(e.message) }
})

export const createCampaign = createAsyncThunk('campaigns/create', async (data, { rejectWithValue }) => {
  try { return await api.post('/campaigns', data) }
  catch (e) { return rejectWithValue(e.message) }
})

export const updateCampaign = createAsyncThunk('campaigns/update', async ({ id, data }, { rejectWithValue }) => {
  try { return await api.put(`/campaigns/${id}`, data) }
  catch (e) { return rejectWithValue(e.message) }
})

export const startCampaign  = createAsyncThunk('campaigns/start',  async (id, { rejectWithValue }) => {
  try { return await api.post(`/campaigns/${id}/start`) }
  catch (e) { return rejectWithValue(e.message) }
})

export const pauseCampaign  = createAsyncThunk('campaigns/pause',  async (id, { rejectWithValue }) => {
  try { return await api.post(`/campaigns/${id}/pause`) }
  catch (e) { return rejectWithValue(e.message) }
})

export const resumeCampaign = createAsyncThunk('campaigns/resume', async (id, { rejectWithValue }) => {
  try { return await api.post(`/campaigns/${id}/resume`) }
  catch (e) { return rejectWithValue(e.message) }
})

export const stopCampaign   = createAsyncThunk('campaigns/stop',   async (id, { rejectWithValue }) => {
  try { return await api.post(`/campaigns/${id}/stop`) }
  catch (e) { return rejectWithValue(e.message) }
})

export const deleteCampaign = createAsyncThunk('campaigns/delete', async (id, { rejectWithValue }) => {
  try { await api.delete(`/campaigns/${id}`); return id }
  catch (e) { return rejectWithValue(e.message) }
})

export const fetchEmailLogs = createAsyncThunk('campaigns/logs', async (params = {}, { rejectWithValue }) => {
  try {
    const q = new URLSearchParams(params).toString()
    return await api.get(`/emails/logs?${q}`)
  }
  catch (e) { return rejectWithValue(e.message) }
})

export const retryFailed = createAsyncThunk('campaigns/retryFailed', async (campaignId, { rejectWithValue }) => {
  try { return await api.post('/emails/retry-failed', { campaignId }) }
  catch (e) { return rejectWithValue(e.message) }
})

const updateCampaignInList = (state, updatedCampaign) => {
  const idx = state.list.findIndex(c => c._id === updatedCampaign._id)
  if (idx !== -1) state.list[idx] = updatedCampaign
  if (state.current?._id === updatedCampaign._id) state.current = updatedCampaign
}

const campaignSlice = createSlice({
  name: 'campaigns',
  initialState: {
    list: [], current: null, logs: [], logsPagination: null,
    pagination: null, loading: false, actionLoading: false, error: null,
  },
  reducers: {
    clearCurrent(state) { state.current = null },
    clearError(state)   { state.error = null },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCampaigns.pending,  (state) => { state.loading = true })
      .addCase(fetchCampaigns.rejected, (state, a) => { state.loading = false; state.error = a.payload })
      .addCase(fetchCampaigns.fulfilled, (state, a) => {
        state.loading = false; state.list = a.payload.campaigns; state.pagination = a.payload.pagination
      })
      .addCase(fetchCampaign.fulfilled, (state, a) => { state.current = a.payload.campaign })
      .addCase(createCampaign.fulfilled, (state, a) => { state.list.unshift(a.payload.campaign) })
      .addCase(updateCampaign.fulfilled, (state, a) => updateCampaignInList(state, a.payload.campaign))
      .addCase(deleteCampaign.fulfilled, (state, a) => { state.list = state.list.filter(c => c._id !== a.payload) })
      .addCase(startCampaign.pending,  (state) => { state.actionLoading = true })
      .addCase(startCampaign.fulfilled, (state, a) => { state.actionLoading = false; if (a.payload.campaign) updateCampaignInList(state, a.payload.campaign) })
      .addCase(startCampaign.rejected,  (state, a) => { state.actionLoading = false; state.error = a.payload })
      .addCase(pauseCampaign.fulfilled,  (state, a) => updateCampaignInList(state, a.payload.campaign))
      .addCase(resumeCampaign.fulfilled, (state) => {})
      .addCase(stopCampaign.fulfilled,   (state, a) => updateCampaignInList(state, a.payload.campaign))
      .addCase(fetchEmailLogs.fulfilled, (state, a) => {
        state.logs = a.payload.logs; state.logsPagination = a.payload.pagination
      })
  },
})

export const { clearCurrent, clearError } = campaignSlice.actions
export default campaignSlice.reducer
