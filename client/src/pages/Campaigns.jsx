import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  fetchCampaigns, startCampaign, pauseCampaign,
  resumeCampaign, stopCampaign, deleteCampaign
} from '../features/campaigns/campaignSlice'
import { fetchEmailLogs, retryFailed } from '../features/campaigns/campaignSlice'
import { Play, Pause, Square, Trash2, RotateCcw, ChevronDown, ChevronUp,
  Loader2, Zap, RefreshCw, Users, Mail, TrendingUp } from 'lucide-react'
import { formatDate, formatDateShort } from '../lib/utils'
import { Link } from 'react-router-dom'

const STATUS_MAP = {
  draft:     { badge: 'badge-draft',     label: 'Draft'     },
  queued:    { badge: 'badge-pending',   label: 'Queued'    },
  running:   { badge: 'badge-running',   label: 'Running'   },
  paused:    { badge: 'badge-paused',    label: 'Paused'    },
  completed: { badge: 'badge-completed', label: 'Completed' },
  stopped:   { badge: 'badge-stopped',   label: 'Stopped'   },
  failed:    { badge: 'badge-failed',    label: 'Failed'    },
}

function ProgressBar({ sent, total }) {
  const pct = total > 0 ? Math.round((sent / total) * 100) : 0
  return (
    <div className="mt-2">
      <div className="flex justify-between text-xs text-slate-500 mb-1">
        <span>{sent} / {total} emails</span>
        <span>{pct}%</span>
      </div>
      <div className="progress-bar"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
    </div>
  )
}

function CampaignCard({ c, onAction }) {
  const [expanded, setExpanded] = useState(false)
  const status = STATUS_MAP[c.status] || STATUS_MAP.draft
  const dispatch = useDispatch()
  const [loading, setLoading] = useState(false)
  const { logs } = useSelector(s => s.campaigns)

  const act = async (thunk, id, successMsg) => {
    setLoading(true)
    try {
      const r = await dispatch(thunk(id))
      if (thunk.fulfilled.match(r)) { toast.success(successMsg); onAction() }
      else toast.error(r.payload || 'Action failed')
    } finally { setLoading(false) }
  }

  const handleExpand = () => {
    setExpanded(e => !e)
    if (!expanded) dispatch(fetchEmailLogs({ campaignId: c._id, limit: 5 }))
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-white break-words">{c.name}</h3>
            <span className={`badge ${status.badge}`}>{status.label}</span>
            {c.status === 'running' && <span className="flex items-center gap-1 text-xs text-brand-400"><span className="w-1.5 h-1.5 bg-brand-400 rounded-full animate-pulse" /> Live</span>}
          </div>
          <p className="text-xs text-slate-500 mt-1">Created {formatDateShort(c.createdAt)}{c.startedAt ? ` · Started ${formatDate(c.startedAt)}` : ''}</p>
          {c.stats?.total > 0 && <ProgressBar sent={c.stats.sent} total={c.stats.total} />}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-6 sm:gap-8 shrink-0 text-center w-full lg:w-auto pt-1 border-t border-white/5 lg:border-0 lg:pt-0">
          {[
            { label: 'Total', val: c.stats?.total || 0 },
            { label: 'Sent',  val: c.stats?.sent  || 0, color: 'text-emerald-400' },
            { label: 'Failed',val: c.stats?.failed || 0, color: 'text-red-400' },
          ].map(({ label, val, color }) => (
            <div key={label} className="flex-1 sm:flex-none">
              <p className={`text-lg font-bold tabular-nums ${color || 'text-white'}`}>{val}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-4 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        {c.status === 'draft' && (
          <button onClick={() => act(startCampaign, c._id, 'Campaign started!')} disabled={loading} className="btn-primary text-xs py-1.5 px-3">
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} Start
          </button>
        )}
        {c.status === 'running' && (
          <button onClick={() => act(pauseCampaign, c._id, 'Campaign paused')} disabled={loading} className="btn-secondary text-xs py-1.5 px-3">
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Pause size={13} />} Pause
          </button>
        )}
        {c.status === 'paused' && (
          <button onClick={() => act(resumeCampaign, c._id, 'Campaign resumed!')} disabled={loading} className="btn-primary text-xs py-1.5 px-3">
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} Resume
          </button>
        )}
        {['running', 'paused'].includes(c.status) && (
          <button onClick={() => act(stopCampaign, c._id, 'Campaign stopped')} disabled={loading} className="btn-danger text-xs py-1.5 px-3">
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Square size={13} />} Stop
          </button>
        )}
        {c.stats?.failed > 0 && (
          <button onClick={async () => { const r = await dispatch(retryFailed(c._id)); toast.success(r.payload?.message || 'Retrying failed emails') }} className="btn-secondary text-xs py-1.5 px-3">
            <RotateCcw size={13} /> Retry Failed
          </button>
        )}
        <span className="grow" aria-hidden />
        {!['running'].includes(c.status) && (
          <button type="button" onClick={() => act(deleteCampaign, c._id, 'Campaign deleted')} disabled={loading} className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
            <Trash2 size={14} />
          </button>
        )}
        <button type="button" onClick={handleExpand} className="p-2 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors" aria-expanded={expanded} aria-label={expanded ? 'Collapse details' : 'Expand details'}>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Expanded logs */}
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="mt-4 pt-4 overflow-hidden" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-xs font-medium text-slate-500 mb-2 uppercase tracking-wider">Recent Logs</p>
            {logs.length > 0 ? (
              <div className="space-y-1.5">
                {logs.filter(l => l.campaign?._id === c._id || l.campaign === c._id).slice(0, 5).map(log => (
                  <div key={log._id} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)' }}>
                    <span className="text-slate-300 truncate">{log.to}</span>
                    <div className="flex items-center gap-2 ml-3 shrink-0">
                      <span className="text-slate-500">{formatDate(log.createdAt)}</span>
                      <span className={`badge ${log.status === 'sent' ? 'badge-sent' : log.status === 'failed' ? 'badge-failed' : 'badge-pending'}`}>{log.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-xs text-slate-600">No logs yet for this campaign.</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function Campaigns() {
  const dispatch = useDispatch()
  const { list, loading, pagination } = useSelector(s => s.campaigns)

  const load = () => dispatch(fetchCampaigns({ limit: 20 }))
  useEffect(() => { load() }, [])

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">{pagination?.total || 0} campaigns total</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={load} className="btn-secondary text-xs py-2 px-3" aria-label="Refresh list"><RefreshCw size={13} /></button>
          <Link to="/templates" className="btn-primary text-xs py-2 px-3 inline-flex items-center justify-center gap-1.5 flex-1 sm:flex-initial min-w-0"><Zap size={13} /> New Campaign</Link>
        </div>
      </div>

      {/* Quick steps banner (first-time) */}
      {list.length === 0 && !loading && (
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-white mb-4">🚀 Get started in 3 steps</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { step: '1', icon: Users, label: 'Upload Recruiters', link: '/recruiters', color: '#6366f1' },
              { step: '2', icon: Mail,  label: 'Create Template',   link: '/templates',  color: '#8b5cf6' },
              { step: '3', icon: Zap,   label: 'Start Campaign',    link: '/campaigns',  color: '#a855f7' },
            ].map(({ step, icon: Icon, label, link, color }) => (
              <Link key={step} to={link} className="flex items-center gap-3 p-4 rounded-xl transition-all hover:bg-white/5"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ background: color }}>
                  {step}
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{label}</p>
                  <Icon size={12} className="text-slate-500 mt-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Campaign cards */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 size={22} className="animate-spin text-slate-500" /></div>
      ) : (
        <div className="space-y-4">
          {list.map(c => <CampaignCard key={c._id} c={c} onAction={load} />)}
        </div>
      )}
    </div>
  )
}
