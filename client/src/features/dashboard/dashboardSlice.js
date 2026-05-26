import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../lib/axios'

export const fetchDashboardStats = createAsyncThunk('dashboard/stats', async (_, { rejectWithValue }) => {
  try { return await api.get('/dashboard/stats') }
  catch (e) { return rejectWithValue(e.message) }
})

export const fetchRecentCampaigns = createAsyncThunk('dashboard/campaigns', async (_, { rejectWithValue }) => {
  try { return await api.get('/dashboard/campaigns') }
  catch (e) { return rejectWithValue(e.message) }
})

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState: {
    overview: null, statusBreakdown: null,
    recentActivity: [], chartData: [],
    recentCampaigns: [], loading: false, error: null,
  },
  reducers: {
    clearError(state) { state.error = null },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardStats.pending,  (state) => { state.loading = true; state.error = null })
      .addCase(fetchDashboardStats.rejected, (state, a) => { state.loading = false; state.error = a.payload })
      .addCase(fetchDashboardStats.fulfilled, (state, a) => {
        state.loading = false
        state.overview        = a.payload.overview
        state.statusBreakdown = a.payload.statusBreakdown
        state.recentActivity  = a.payload.recentActivity
        state.chartData       = a.payload.chartData
      })
      .addCase(fetchRecentCampaigns.fulfilled, (state, a) => {
        state.recentCampaigns = a.payload.campaigns
      })
  },
})

export const { clearError } = dashboardSlice.actions
export default dashboardSlice.reducer
