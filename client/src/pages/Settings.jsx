import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { updateProfile, saveEmailConfig, changePassword } from '../features/auth/authSlice'
import { User, Mail, Lock, Shield, Eye, EyeOff, CheckCircle, Loader2, AlertTriangle, ExternalLink } from 'lucide-react'

function Section({ title, icon: Icon, children }) {
  return (
    <div className="glass-card p-4 sm:p-6">
      <h2 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
        <Icon size={14} className="text-brand-400" /> {title}
      </h2>
      {children}
    </div>
  )
}

export default function Settings() {
  const dispatch = useDispatch()
  const { user } = useSelector(s => s.auth)

  const [profile, setProfile] = useState({ name: user?.name || '', senderName: user?.senderName || '' })
  const [emailCfg, setEmailCfg] = useState({ senderEmail: user?.senderEmail || '', appPassword: '', senderName: user?.senderName || '' })
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' })
  const [showAppPass, setShowAppPass] = useState(false)
  const [loading, setLoading] = useState({ profile: false, email: false, password: false })

  const act = async (key, thunk, data, msg) => {
    setLoading(l => ({ ...l, [key]: true }))
    try {
      const r = await dispatch(thunk(data))
      if (thunk.fulfilled.match(r)) toast.success(msg)
      else toast.error(r.payload || 'Failed')
    } finally { setLoading(l => ({ ...l, [key]: false })) }
  }

  return (
    <div className="space-y-5 max-w-2xl w-full animate-fade-in">
      {/* Gmail config alert */}
      {!user?.isEmailConfigured && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-3 p-4 rounded-xl"
          style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-400">Gmail not configured</p>
            <p className="text-xs text-amber-400/70 mt-0.5">Configure your Gmail account below to start sending emails. You'll need a Gmail App Password.</p>
          </div>
        </motion.div>
      )}

      {/* Profile */}
      <Section title="Profile" icon={User}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Full Name</label>
              <input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                className="input-field" placeholder="John Doe" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Display Name (in emails)</label>
              <input value={profile.senderName} onChange={e => setProfile(p => ({ ...p, senderName: e.target.value }))}
                className="input-field" placeholder="John Doe" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Account Email</label>
            <input value={user?.email || ''} disabled className="input-field opacity-50 cursor-not-allowed" />
          </div>
          <div className="flex justify-end">
            <button onClick={() => act('profile', updateProfile, profile, 'Profile updated!')}
              disabled={loading.profile} className="btn-primary text-xs">
              {loading.profile ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : 'Save Profile'}
            </button>
          </div>
        </div>
      </Section>

      {/* Gmail Config */}
      <Section title="Gmail Configuration" icon={Mail}>
        <div className="space-y-4">
          <div className="flex items-center gap-2 p-3 rounded-xl text-xs"
            style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)' }}>
            <Shield size={13} className="text-brand-400 shrink-0" />
            <span className="text-slate-400">Your Gmail App Password is AES-256 encrypted before storing. We never store your main Gmail password.</span>
          </div>

          {user?.isEmailConfigured && (
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
              <CheckCircle size={13} /> Gmail connected — {user.senderEmail}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Gmail Address</label>
            <input type="email" value={emailCfg.senderEmail}
              onChange={e => setEmailCfg(c => ({ ...c, senderEmail: e.target.value }))}
              className="input-field" placeholder="yourname@gmail.com" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-400">Gmail App Password</label>
              <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer"
                className="text-xs text-brand-400 flex items-center gap-1 hover:text-brand-300">
                Get App Password <ExternalLink size={10} />
              </a>
            </div>
            <div className="relative">
              <input type={showAppPass ? 'text' : 'password'} value={emailCfg.appPassword}
                onChange={e => setEmailCfg(c => ({ ...c, appPassword: e.target.value }))}
                className="input-field pr-10 font-mono" placeholder="xxxx xxxx xxxx xxxx" />
              <button type="button" onClick={() => setShowAppPass(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                {showAppPass ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <p className="text-xs text-slate-600 mt-1">Enable 2FA on Google, then generate an App Password under "Security"</p>
          </div>
          <div className="flex justify-end">
            <button onClick={() => act('email', saveEmailConfig, emailCfg, 'Gmail configured and verified! ✅')}
              disabled={loading.email || !emailCfg.senderEmail || !emailCfg.appPassword}
              className="btn-primary text-xs disabled:opacity-50">
              {loading.email ? <><Loader2 size={13} className="animate-spin" /> Verifying…</> : <><CheckCircle size={13} /> Verify & Save</>}
            </button>
          </div>
        </div>
      </Section>

      {/* Change Password */}
      <Section title="Change Password" icon={Lock}>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Current Password</label>
            <input type="password" value={passwords.currentPassword}
              onChange={e => setPasswords(p => ({ ...p, currentPassword: e.target.value }))}
              className="input-field" placeholder="••••••••" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">New Password</label>
            <input type="password" value={passwords.newPassword}
              onChange={e => setPasswords(p => ({ ...p, newPassword: e.target.value }))}
              className="input-field" placeholder="Min. 6 characters" />
          </div>
          <div className="flex justify-end">
            <button onClick={() => act('password', changePassword, passwords, 'Password changed!')}
              disabled={loading.password || !passwords.currentPassword || !passwords.newPassword}
              className="btn-secondary text-xs disabled:opacity-50">
              {loading.password ? <><Loader2 size={13} className="animate-spin" /> Updating…</> : 'Update Password'}
            </button>
          </div>
        </div>
      </Section>

      {/* Plan info */}
      <div className="glass-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">Current Plan: <span className="text-gradient">{user?.plan?.toUpperCase()}</span></p>
            <p className="text-xs text-slate-500 mt-1">Free plan — up to 100 emails/day</p>
          </div>
          <span className="badge badge-running w-fit">FREE</span>
        </div>
      </div>
    </div>
  )
}
