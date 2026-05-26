import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { fetchDashboardStats, fetchRecentCampaigns } from '../features/dashboard/dashboardSlice'
import { Users, Mail, Clock, XCircle, TrendingUp, Zap, ArrowRight, CheckCircle } from 'lucide-react'
import { formatDate, formatDateShort } from '../lib/utils'

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.4 } }),
}

function StatCard({ icon: Icon, label, value, sub, color, index }) {
  return (
    <motion.div custom={index} variants={cardVariants} initial="hidden" animate="visible" className="stat-card">
      <div className="flex items-start justify-between mb-4">
        <div className="p-2.5 rounded-xl" style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
          <Icon size={18} style={{ color }} />
        </div>
        {sub !== undefined && (
          <span className="text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
            {sub}
          </span>
        )}
      </div>
      <p className="text-2xl sm:text-3xl font-bold text-white mb-1 tabular-nums">{value ?? '—'}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </motion.div>
  )
}

const STATUS_COLORS = { sent: '#10b981', pending: '#f59e0b', failed: '#ef4444', retried: '#6366f1' }

const campaignStatusBadge = (status) => {
  const map = {
    running: 'badge-running', completed: 'badge-completed', paused: 'badge-paused',
    draft: 'badge-draft', stopped: 'badge-stopped', failed: 'badge-failed',
  }
  return <span className={`badge ${map[status] || 'badge-draft'}`}>{status}</span>
}

export default function Dashboard() {
  const dispatch = useDispatch()
  const { overview, statusBreakdown, recentActivity, chartData, recentCampaigns, loading } = useSelector((s) => s.dashboard)

  useEffect(() => {
    dispatch(fetchDashboardStats())
    dispatch(fetchRecentCampaigns())
  }, [dispatch])

  const pieData = statusBreakdown
    ? Object.entries(statusBreakdown)
        .filter(([k]) => ['sent', 'pending', 'failed'].includes(k))
        .map(([k, v]) => ({ name: k, value: v }))
    : []

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
      <div className="glass-card px-3 py-2 text-xs">
        <p className="text-slate-400 mb-1">{label}</p>
        <p className="text-white font-semibold">{payload[0].value} emails sent</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard index={0} icon={Users}    label="Total Recruiters"   value={overview?.totalRecruiters ?? 0}  color="#6366f1" />
        <StatCard index={1} icon={Mail}     label="Emails Sent"        value={overview?.emailsSent ?? 0}       color="#10b981" sub={`${overview?.successRate ?? 0}% success`} />
        <StatCard index={2} icon={Clock}    label="Pending Emails"     value={overview?.emailsPending ?? 0}    color="#f59e0b" />
        <StatCard index={3} icon={XCircle}  label="Failed Emails"      value={overview?.emailsFailed ?? 0}     color="#ef4444" />
      </div>

      {/* Chart + Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Area chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="glass-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-white">Email Activity</h3>
              <p className="text-xs text-slate-500 mt-0.5">Emails sent over last 7 days</p>
            </div>
            <TrendingUp size={16} className="text-brand-400" />
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200} className="min-h-[200px]">
              <AreaChart data={chartData} margin={{ top: 5, right: 4, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="emailGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}   />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="sent" stroke="#6366f1" strokeWidth={2} fill="url(#emailGrad)" dot={{ fill: '#6366f1', r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-600 text-sm">No data yet — start a campaign!</div>
          )}
        </motion.div>

        {/* Pie chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-1">Status Breakdown</h3>
          <p className="text-xs text-slate-500 mb-4">All-time distribution</p>
          {pieData.some(d => d.value > 0) ? (
            <>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={3} dataKey="value">
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#6366f1'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, n.charAt(0).toUpperCase() + n.slice(1)]} contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {pieData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ background: STATUS_COLORS[d.name] }} />
                      <span className="text-slate-400 capitalize">{d.name}</span>
                    </div>
                    <span className="text-white font-medium">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-36 flex items-center justify-center text-slate-600 text-sm text-center">No emails sent yet</div>
          )}
        </motion.div>
      </div>

      {/* Recent campaigns + activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent campaigns */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2"><Zap size={14} className="text-brand-400" /> Recent Campaigns</h3>
            <Link to="/campaigns" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">View all <ArrowRight size={12} /></Link>
          </div>
          {recentCampaigns.length > 0 ? (
            <div className="space-y-2">
              {recentCampaigns.map((c) => (
                <div key={c._id} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate font-medium">{c.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{formatDateShort(c.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-3">
                    <span className="text-xs text-slate-400">{c.stats?.sent || 0}/{c.stats?.total || 0}</span>
                    {campaignStatusBadge(c.status)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-600 text-sm">
              <Zap size={24} className="mx-auto mb-2 opacity-30" />
              No campaigns yet. <Link to="/campaigns" className="text-brand-400">Create one</Link>
            </div>
          )}
        </motion.div>

        {/* Recent activity */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2"><CheckCircle size={14} className="text-emerald-400" /> Recent Activity</h3>
            <Link to="/logs" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">View logs <ArrowRight size={12} /></Link>
          </div>
          {recentActivity.length > 0 ? (
            <div className="space-y-2">
              {recentActivity.map((log) => (
                <div key={log._id} className="flex items-start gap-3 p-2.5 rounded-xl" style={{ background: 'rgba(255,255,255,0.02)' }}>
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${log.status === 'sent' ? 'bg-emerald-400' : log.status === 'failed' ? 'bg-red-400' : 'bg-amber-400'}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-white truncate">{log.recruiter?.hrName} at <span className="text-brand-400">{log.recruiter?.companyName}</span></p>
                    <p className="text-xs text-slate-500 mt-0.5">{formatDate(log.createdAt)}</p>
                  </div>
                  <span className={`badge shrink-0 ${log.status === 'sent' ? 'badge-sent' : log.status === 'failed' ? 'badge-failed' : 'badge-pending'}`}>
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-600 text-sm">
              <Mail size={24} className="mx-auto mb-2 opacity-30" />
              No activity yet. Start a campaign!
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
