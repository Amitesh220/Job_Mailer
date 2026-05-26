import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useSelector, useDispatch } from 'react-redux'
import { logout } from '../../features/auth/authSlice'
import {
  LayoutDashboard, Users, FileText, Mail,
  Settings, LogOut, Zap, ChevronLeft, ChevronRight,
  ScrollText, Inbox
} from 'lucide-react'
import { Sparkles } from 'lucide-react'
import { getInitials } from '../../lib/utils'
import { useMediaQuery } from '../../hooks/useMediaQuery'

const navItems = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard'  },
  { to: '/recruiters', icon: Users,           label: 'Recruiters' },
  { to: '/resume',     icon: FileText,        label: 'Resume'     },
  { to: '/ai-resume-studio', icon: Sparkles,  label: 'AI Resume Studio' },
  { to: '/templates',  icon: Mail,            label: 'Templates'  },
  { to: '/campaigns',  icon: Zap,             label: 'Campaigns'  },
  { to: '/logs',       icon: ScrollText,      label: 'Email Logs' },
  { to: '/settings',   icon: Settings,        label: 'Settings'   },
]

const MOBILE_DRAWER_W = 260

export default function Sidebar({ mobileOpen, onMobileClose }) {
  const [collapsed, setCollapsed] = useState(false)
  const dispatch = useDispatch()
  const { user } = useSelector((s) => s.auth)
  const isLg = useMediaQuery('(min-width: 1024px)')
  const showLabels = isLg ? !collapsed : true
  const drawerWidth = isLg ? undefined : MOBILE_DRAWER_W

  return (
    <motion.aside
      animate={
        isLg
          ? { width: collapsed ? 72 : 240 }
          : { width: drawerWidth }
      }
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className={`
        flex flex-col h-screen shrink-0 overflow-hidden z-50
        fixed lg:relative inset-y-0 left-0
        ${isLg ? '' : mobileOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
        transition-transform duration-300 ease-out lg:transition-none
        shadow-[4px_0_24px_rgba(0,0,0,0.35)] lg:shadow-none
      `}
      style={{ background: 'linear-gradient(180deg, #0f0f1a 0%, #13131f 100%)', borderRight: '1px solid rgba(255,255,255,0.06)' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 mb-2">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 20px rgba(99,102,241,0.4)' }}>
          <Inbox size={16} className="text-white" />
        </div>
        <AnimatePresence>
          {showLabels && (
            <motion.span
              initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
              className="text-white font-bold text-base whitespace-nowrap"
            >
              JobMailer <span className="text-gradient">AI</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-0.5">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} onClick={() => !isLg && onMobileClose?.()}>
            {({ isActive }) => (
              <div className={`nav-item ${isActive ? 'active' : ''}`}>
                <Icon size={18} className="shrink-0" />
                <AnimatePresence>
                  {showLabels && (
                    <motion.span
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                      className="whitespace-nowrap text-sm"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-white/5">
        <div className={`flex items-center gap-3 p-2 rounded-xl ${isLg && collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
            {getInitials(user?.name)}
          </div>
          <AnimatePresence>
            {showLabels && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {showLabels && (
              <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                type="button"
                onClick={() => dispatch(logout())}
                className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                <LogOut size={14} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        className="hidden lg:flex absolute top-5 -right-3 w-6 h-6 rounded-full items-center justify-center text-slate-400 hover:text-white transition-colors z-10"
        style={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)' }}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </motion.aside>
  )
}
