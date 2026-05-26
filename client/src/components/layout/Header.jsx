import { useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Bell, Menu } from 'lucide-react'

const pageTitle = {
  '/dashboard':  { title: 'Dashboard',   subtitle: 'Overview of your email campaigns' },
  '/recruiters': { title: 'Recruiters',  subtitle: 'Manage your recruiter contacts'   },
  '/resume':     { title: 'Resume',      subtitle: 'Upload and manage your resume'    },
  '/templates':  { title: 'Templates',   subtitle: 'Create personalized email templates' },
  '/campaigns':  { title: 'Campaigns',   subtitle: 'Manage bulk email campaigns'      },
  '/logs':       { title: 'Email Logs',  subtitle: 'Track every email activity'       },
  '/settings':   { title: 'Settings',    subtitle: 'Account and email configuration'  },
}

export default function Header({ onMenuClick }) {
  const { pathname } = useLocation()
  const { user } = useSelector((s) => s.auth)
  const page = pageTitle[pathname] || { title: 'JobMailer AI', subtitle: '' }

  return (
    <header className="flex items-start sm:items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-4 shrink-0"
      style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(10,10,15,0.6)', backdropFilter: 'blur(12px)' }}>
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden mt-0.5 p-2 -ml-1 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-white truncate">{page.title}</h1>
          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 sm:line-clamp-none">{page.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap justify-end">
        {user && !user.isEmailConfigured && (
          <a href="/settings"
            className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium text-amber-400 transition-colors max-w-[10rem] sm:max-w-none truncate"
            style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
            <Bell size={12} className="shrink-0" />
            <span className="truncate"><span className="hidden min-[400px]:inline">Configure </span>Gmail</span>
          </a>
        )}

        <span className="px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold text-brand-300"
          style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.2)' }}>
          {user?.plan?.toUpperCase() || 'FREE'}
        </span>
      </div>
    </header>
  )
}
