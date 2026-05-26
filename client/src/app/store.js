import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/auth/authSlice'
import recruiterReducer from '../features/recruiters/recruiterSlice'
import campaignReducer from '../features/campaigns/campaignSlice'
import dashboardReducer from '../features/dashboard/dashboardSlice'
import aiResumeReducer from '../features/aiResume/aiResumeSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    recruiters: recruiterReducer,
    campaigns: campaignReducer,
    dashboard: dashboardReducer,
    aiResume: aiResumeReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }),
})
