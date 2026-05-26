import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { Trash2, RefreshCw, ChevronDown, Brain } from 'lucide-react'
import { fetchResumeVersions, deleteResumeVersion } from '../../features/aiResume/aiResumeSlice'
import { formatDate } from '../../lib/utils'

const scoreTone = (score) => {
  const s = Number(score || 0)
  if (s <= 40) return 'text-red-300 bg-red-500/10 border-red-500/20'
  if (s <= 70) return 'text-amber-300 bg-amber-500/10 border-amber-500/20'
  return 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'
}

function SkeletonCard() {
  return <div className="glass-card p-4 animate-pulse h-[88px]" />
}

export default function VersionHistory() {
  const dispatch = useDispatch()
  const { versions, isLoadingVersions } = useSelector((s) => s.aiResume)
  const [openId, setOpenId] = useState(null)

  const sorted = useMemo(() => versions || [], [versions])

  const load = () => dispatch(fetchResumeVersions())

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!confirm('Delete this saved analysis version?')) return
    const r = await dispatch(deleteResumeVersion(id))
    if (deleteResumeVersion.fulfilled.match(r)) toast.success('Version deleted')
    else toast.error(r.payload || 'Delete failed')
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">Saved Analyses</h2>
          <p className="text-xs text-slate-500 mt-0.5">Your last 20 saved versions</p>
        </div>
        <button type="button" onClick={load} className="btn-secondary text-xs py-2 px-3" aria-label="Refresh">
          <RefreshCw size={13} />
        </button>
      </div>

      {isLoadingVersions ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : sorted.length ? (
        <div className="space-y-3">
          <AnimatePresence>
            {sorted.map((v) => {
              const isOpen = openId === v._id
              return (
                <motion.div
                  key={v._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-card p-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{v.name}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {v.companyName ? (
                          <span className="text-xs text-slate-400 bg-white/5 px-2 py-1 rounded-full border border-white/10">
                            {v.companyName}
                          </span>
                        ) : null}
                        <span className={`text-xs px-2 py-1 rounded-full border ${scoreTone(v.matchScore)}`}>
                          {Math.round(Number(v.matchScore || 0))}% match
                        </span>
                        <span className="text-xs text-slate-500">{formatDate(v.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? null : v._id)}
                        className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                      >
                        View <ChevronDown size={13} className={isOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(v._id)}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        aria-label="Delete"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
                          <div className="rounded-xl p-4 border border-white/10 bg-white/[0.02]">
                            <p className="text-xs font-semibold text-white mb-2 flex items-center gap-2">
                              <Brain size={14} className="text-brand-400" /> Summary
                            </p>
                            <p className="text-sm text-slate-300 italic leading-relaxed">{v.summary || '—'}</p>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                            <div className="rounded-xl p-4 border border-white/10 bg-white/[0.02]">
                              <p className="text-xs font-semibold text-white mb-2">Matched Skills</p>
                              {v.matchedSkills?.length ? (
                                <div className="flex flex-wrap gap-2">
                                  {v.matchedSkills.map((s) => (
                                    <span key={s} className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-full">
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              ) : <p className="text-xs text-slate-500">None found</p>}
                            </div>
                            <div className="rounded-xl p-4 border border-white/10 bg-white/[0.02]">
                              <p className="text-xs font-semibold text-white mb-2">Missing Skills</p>
                              {v.missingSkills?.length ? (
                                <div className="flex flex-wrap gap-2">
                                  {v.missingSkills.map((s) => (
                                    <span key={s} className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 px-2 py-1 rounded-full">
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              ) : <p className="text-xs text-slate-500">None found</p>}
                            </div>
                          </div>

                          {v.suggestions?.length ? (
                            <div className="rounded-xl p-4 border border-white/10 bg-white/[0.02]">
                              <p className="text-xs font-semibold text-white mb-2">Suggestions</p>
                              <div className="space-y-2">
                                {v.suggestions.slice(0, 8).map((s, i) => (
                                  <div key={i} className="text-sm">
                                    <p className="text-slate-400 text-xs">Original: <span className="text-slate-300">{s.original}</span></p>
                                    <p className="text-white text-xs mt-0.5">Improved: <span className="text-slate-100">{s.rewritten}</span></p>
                                  </div>
                                ))}
                              </div>
                              {v.suggestions.length > 8 ? (
                                <p className="text-xs text-slate-500 mt-3">Showing 8 of {v.suggestions.length} suggestions</p>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      ) : (
        <div className="glass-card p-8 text-center">
          <p className="text-sm text-slate-400">No saved analyses yet. Run your first analysis above.</p>
        </div>
      )}
    </div>
  )
}

