import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { getMe } from './features/auth/authSlice'
import Layout from './components/layout/Layout'
import Login from './pages/auth/Login'
import Signup from './pages/auth/Signup'
import Dashboard from './pages/Dashboard'
import Recruiters from './pages/Recruiters'
import ResumePage from './pages/Resume'
import AIResumeStudio from './pages/AIResumeStudio'
import Templates from './pages/Templates'
import Campaigns from './pages/Campaigns'
import Settings from './pages/Settings'
import Logs from './pages/Logs'

function ProtectedRoute({ children }) {
  const { token } = useSelector((s) => s.auth)
  if (!token) return <Navigate to="/login" replace />
  return children
}

function GuestRoute({ children }) {
  const { token } = useSelector((s) => s.auth)
  if (token) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  const dispatch = useDispatch()
  const { token } = useSelector((s) => s.auth)

  useEffect(() => {
    if (token) dispatch(getMe())
  }, [dispatch, token])

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login"  element={<GuestRoute><Login  /></GuestRoute>} />
      <Route path="/signup" element={<GuestRoute><Signup /></GuestRoute>} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard"  element={<Dashboard  />} />
        <Route path="/recruiters" element={<Recruiters />} />
        <Route path="/resume"     element={<ResumePage />} />
        <Route path="/ai-resume-studio" element={<AIResumeStudio />} />
        <Route path="/templates"  element={<Templates  />} />
        <Route path="/campaigns"  element={<Campaigns  />} />
        <Route path="/logs"       element={<Logs       />} />
        <Route path="/settings"   element={<Settings   />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
