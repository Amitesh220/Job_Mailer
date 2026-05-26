import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchEmailLogs } from '../features/campaigns/campaignSlice'
import { formatDate } from '../lib/utils'
import { ScrollText, ChevronLeft, ChevronRight, RefreshCw, Loader2 } from 'lucide-react'

export default function Logs() {
  const dispatch = useDispatch()
  const { logs, logsPagination, loading } = useSelector(s => s.campaigns)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')

  const load = () => dispatch(fetchEmailLogs({ page, limit: 30, status }))

  useEffect(() => { load() }, [page, status])

  const statusBadge = (s) => {
    const map = { sent: 'badge-sent', failed: 'badge-failed', sending: 'badge-running', queued: 'badge-pending', retrying: 'badge-retried' }
    return <span className={`badge ${map[s] || 'badge-pending'}`}>{s}</span>
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 min-w-0">
            <ScrollText size={14} className="text-brand-400 shrink-0" /> <span className="truncate">Email Logs</span>
            {logsPagination && <span className="text-slate-500 font-normal shrink-0">({logsPagination.total})</span>}
          </h2>
          <div className="flex gap-2 w-full sm:w-auto">
            <select value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}
              className="input-field py-1.5 text-xs flex-1 sm:flex-initial sm:w-36 min-w-0">
              <option value="">All status</option>
              <option value="sent">Sent</option>
              <option value="failed">Failed</option>
              <option value="queued">Queued</option>
              <option value="retrying">Retrying</option>
            </select>
            <button type="button" onClick={load} className="btn-secondary py-1.5 px-2.5 text-xs shrink-0" aria-label="Refresh logs"><RefreshCw size={13} /></button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 size={22} className="animate-spin text-slate-500" /></div>
        ) : logs.length > 0 ? (
          <>
            <div className="overflow-x-auto rounded-xl -mx-1 px-1" style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
              <table className="data-table min-w-[720px]">
                <thead>
                  <tr>
                    <th>Recipient</th>
                    <th>Company</th>
                    <th>Campaign</th>
                    <th>Status</th>
                    <th>Attempt</th>
                    <th>Sent At</th>
                    <th>Error</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map(log => (
                    <tr key={log._id}>
                      <td className="text-xs font-mono text-brand-400">{log.to}</td>
                      <td className="font-medium text-white text-xs">{log.recruiter?.companyName || '—'}</td>
                      <td className="text-xs text-slate-400 truncate max-w-32">{log.campaign?.name || '—'}</td>
                      <td>{statusBadge(log.status)}</td>
                      <td className="text-xs text-slate-500 text-center">{log.attemptNumber}</td>
                      <td className="text-xs text-slate-500">{log.sentAt ? formatDate(log.sentAt) : '—'}</td>
                      <td className="text-xs text-red-400 max-w-40 truncate" title={log.error}>{log.error || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {logsPagination && logsPagination.pages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <p className="text-xs text-slate-500">Page {logsPagination.page} of {logsPagination.pages}</p>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                    className="btn-secondary py-1.5 px-2.5 text-xs disabled:opacity-40"><ChevronLeft size={13} /></button>
                  <button disabled={page === logsPagination.pages} onClick={() => setPage(p => p + 1)}
                    className="btn-secondary py-1.5 px-2.5 text-xs disabled:opacity-40"><ChevronRight size={13} /></button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16 text-slate-600">
            <ScrollText size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No email logs yet</p>
            <p className="text-xs mt-1">Start a campaign to see activity here</p>
          </div>
        )}
      </div>
    </div>
  )
}
