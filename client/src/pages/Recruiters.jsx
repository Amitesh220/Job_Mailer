import { useState, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import toast from 'react-hot-toast'
import { previewFile, saveRecruiters, fetchRecruiters, deleteRecruiter, clearPreview } from '../features/recruiters/recruiterSlice'
import { Upload, Search, Trash2, CheckCircle, XCircle, AlertCircle, Loader2, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDate } from '../lib/utils'
import { useEffect } from 'react'

export default function Recruiters() {
  const dispatch = useDispatch()
  const { list, pagination, preview, previewStats, loading, saving } = useSelector((s) => s.recruiters)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [step, setStep] = useState('list') // 'list' | 'preview'

  useEffect(() => {
    dispatch(fetchRecruiters({ page, limit: 50, search, status: statusFilter }))
  }, [dispatch, page, search, statusFilter])

  const onDrop = useCallback(async (files) => {
    if (!files.length) return
    const fd = new FormData()
    fd.append('file', files[0])
    const res = await dispatch(previewFile(fd))
    if (previewFile.fulfilled.match(res)) {
      setStep('preview')
      toast.success(`Parsed ${res.payload.stats.total} rows — ${res.payload.stats.valid} valid`)
    } else {
      toast.error(res.payload || 'Failed to parse file')
    }
  }, [dispatch])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'text/csv': ['.csv'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'], 'application/vnd.ms-excel': ['.xls'] },
    maxFiles: 1,
  })

  const handleSave = async () => {
    if (!preview?.length) return
    const res = await dispatch(saveRecruiters({ recruiters: preview }))
    if (saveRecruiters.fulfilled.match(res)) {
      toast.success(`${preview.length} recruiters saved!`)
      setStep('list')
      dispatch(fetchRecruiters({ page: 1, limit: 50 }))
    } else {
      toast.error(res.payload || 'Failed to save')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this recruiter?')) return
    await dispatch(deleteRecruiter(id))
    toast.success('Recruiter deleted')
  }

  const statusBadge = (s) => {
    const map = { sent: 'badge-sent', pending: 'badge-pending', failed: 'badge-failed', retried: 'badge-retried' }
    return <span className={`badge ${map[s] || 'badge-pending'}`}>{s}</span>
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Upload zone */}
      <div className="glass-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><Upload size={14} className="text-brand-400 shrink-0" /> Upload Recruiter Data</h2>
        <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
          <input {...getInputProps()} />
          {loading && step !== 'list' ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 size={28} className="animate-spin text-brand-400" />
              <p className="text-sm text-slate-400">Parsing file…</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                <Upload size={22} className="text-brand-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Drop your file here, or <span className="text-brand-400">browse</span></p>
                <p className="text-xs text-slate-500 mt-1">Supports CSV, XLSX, XLS — columns: Company Name, HR Name, HR Email</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Preview table */}
      <AnimatePresence>
        {step === 'preview' && preview && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass-card p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-4">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-white">Preview — {previewStats?.valid} valid records</h2>
                <p className="text-xs text-slate-500 mt-0.5">{previewStats?.invalid} invalid rows skipped</p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button type="button" onClick={() => { setStep('list'); dispatch(clearPreview()) }} className="btn-secondary text-xs px-3 py-1.5">Cancel</button>
                <button type="button" onClick={handleSave} disabled={saving} className="btn-primary text-xs px-3 py-1.5">
                  {saving ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : <><CheckCircle size={13} /> Save {preview.length} Recruiters</>}
                </button>
              </div>
            </div>
            <div className="overflow-x-auto overflow-y-auto rounded-xl -mx-1 px-1" style={{ border: '1px solid rgba(255,255,255,0.06)', maxHeight: 'min(400px, 55vh)' }}>
              <table className="data-table min-w-[600px]">
                <thead style={{ position: 'sticky', top: 0, zIndex: 1, background: '#0f1117' }}>
                  <tr><th>#</th><th>Company</th><th>HR Name</th><th>HR Email</th><th>Job Title</th></tr>
                </thead>
                <tbody>
                  {preview.map((r, i) => (
                    <tr key={i}>
                      <td className="text-slate-500 text-xs">{r.rowIndex - 1}</td>
                      <td className="font-medium text-white">{r.companyName}</td>
                      <td>{r.hrName}</td>
                      <td className="text-brand-400 text-xs font-mono">{r.hrEmail}</td>
                      <td className="text-slate-500">{r.jobTitle || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* List view */}
      <div className="glass-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:gap-4 mb-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-sm font-semibold text-white shrink-0">Recruiter Database {pagination && <span className="text-slate-500 font-normal">({pagination.total})</span>}</h2>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end flex-1 min-w-0">
            <div className="relative w-full sm:w-48 min-w-0">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search…" className="input-field pl-8 py-2 text-xs w-full" />
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
                className="input-field py-2 text-xs flex-1 sm:flex-initial sm:w-36 min-w-0">
                <option value="">All status</option>
                <option value="pending">Pending</option>
                <option value="sent">Sent</option>
                <option value="failed">Failed</option>
              </select>
              <button type="button" onClick={() => dispatch(fetchRecruiters({ page, limit: 50, search, status: statusFilter }))}
                className="btn-secondary py-2 px-3 text-xs shrink-0"
                aria-label="Refresh list">
                <RefreshCw size={13} />
              </button>
            </div>
          </div>
        </div>

        {loading && step === 'list' ? (
          <div className="flex items-center justify-center py-16 text-slate-500"><Loader2 size={22} className="animate-spin" /></div>
        ) : list.length > 0 ? (
          <>
            <div className="overflow-x-auto rounded-xl -mx-1 px-1" style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
              <table className="data-table min-w-[640px]">
                <thead><tr><th>Company</th><th>HR Name</th><th>Email</th><th>Status</th><th>Sent At</th><th></th></tr></thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r._id}>
                      <td className="font-medium text-white">{r.companyName}</td>
                      <td>{r.hrName}</td>
                      <td className="text-xs font-mono text-brand-400">{r.hrEmail}</td>
                      <td>{statusBadge(r.emailStatus)}</td>
                      <td className="text-xs text-slate-500">{r.sentAt ? formatDate(r.sentAt) : '—'}</td>
                      <td>
                        <button onClick={() => handleDelete(r._id)} className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination && pagination.pages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <p className="text-xs text-slate-500">Page {pagination.page} of {pagination.pages}</p>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary py-1.5 px-2.5 text-xs disabled:opacity-40"><ChevronLeft size={13} /></button>
                  <button disabled={page === pagination.pages} onClick={() => setPage(p => p + 1)} className="btn-secondary py-1.5 px-2.5 text-xs disabled:opacity-40"><ChevronRight size={13} /></button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16 text-slate-600">
            <Upload size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No recruiters yet — upload a CSV or XLSX file above</p>
          </div>
        )}
      </div>
    </div>
  )
}
