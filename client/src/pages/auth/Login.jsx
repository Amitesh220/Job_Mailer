import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import { login, clearError } from '../../features/auth/authSlice'
import { Mail, Lock, Eye, EyeOff, Inbox, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Login() {
  const dispatch = useDispatch()
  const { loading, error } = useSelector((s) => s.auth)
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)

  const handleChange = (e) => {
    dispatch(clearError())
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = await dispatch(login(form))
    if (login.fulfilled.match(result)) {
      toast.success('Welcome back!')
    } else {
      toast.error(result.payload || 'Login failed')
    }
  }

  return (
    <div className="min-h-screen flex bg-dark-900 bg-mesh">
      {/* Left panel */}
      <motion.div
        initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}
        className="hidden lg:flex flex-col justify-between w-[480px] shrink-0 p-12 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
      >
        {/* Glow orb */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)', filter: 'blur(40px)' }} />

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 24px rgba(99,102,241,0.5)' }}>
            <Inbox size={20} className="text-white" />
          </div>
          <span className="text-xl font-bold text-white">JobMailer <span className="text-gradient">AI</span></span>
        </div>

        <div className="space-y-6 z-10">
          <h2 className="text-4xl font-bold text-white leading-tight">
            Automate your<br /><span className="text-gradient">job hunt</span> at scale
          </h2>
          <p className="text-slate-400 text-base leading-relaxed">
            Send hundreds of personalized job application emails to recruiters automatically. Let AI handle the outreach while you focus on interviews.
          </p>

          <div className="space-y-3">
            {[
              '📧 Bulk email to 500+ recruiters in minutes',
              '🤖 AI-personalized messages for each company',
              '📊 Real-time analytics and tracking',
              '🔒 Secure Gmail integration',
            ].map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm text-slate-300"
                style={{ padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
                {f}
              </div>
            ))}
          </div>
        </div>

        <p className="text-slate-600 text-xs z-10">© 2025 JobMailer AI. All rights reserved.</p>
      </motion.div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
          className="w-full max-w-md"
        >
          <div className="glass-card p-8">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-white">Welcome back</h1>
              <p className="text-slate-400 text-sm mt-1">Sign in to your JobMailer account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Email address</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email" name="email" value={form.email} onChange={handleChange}
                    placeholder="you@example.com" required
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPass ? 'text' : 'password'} name="password" value={form.password} onChange={handleChange}
                    placeholder="••••••••" required
                    className="input-field pl-10 pr-10"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {error && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  {error}
                </motion.p>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
                {loading ? <><Loader2 size={16} className="animate-spin" /> Signing in…</> : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <span className="text-sm text-slate-500">Don't have an account? </span>
              <Link to="/signup" className="text-sm font-medium text-brand-400 hover:text-brand-300 transition-colors">
                Create one free
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
