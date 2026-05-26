import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Brain, CheckCircle, XCircle, Copy, Sparkles, FileDown, Download, Loader2 } from 'lucide-react'
import { generatePDF } from '../../features/aiResume/aiResumeSlice'

const scoreColor = (score) => {
  if (score <= 40) return { text: 'text-red-400', ring: 'ring-red-400/40', bg: 'bg-red-500/10', label: 'Low match' }
  if (score <= 70) return { text: 'text-amber-400', ring: 'ring-amber-400/40', bg: 'bg-amber-500/10', label: 'Moderate match' }
  return { text: 'text-emerald-400', ring: 'ring-emerald-400/40', bg: 'bg-emerald-500/10', label: 'Strong match' }
}

function SkillPills({ title, items, tone }) {
  return (
    <div className="glass-card p-4">
      <p className="text-xs font-semibold text-white mb-3">{title}</p>
      {items?.length ? (
        <div className="flex flex-wrap gap-2">
          {items.map((s) => (
            <span
              key={s}
              className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
                tone === 'good'
                  ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'
                  : 'text-red-300 bg-red-500/10 border-red-500/20'
              }`}
            >
              {tone === 'good' ? <CheckCircle size={12} /> : <XCircle size={12} />}
              {s}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500">None found</p>
      )}
    </div>
  )
}

export default function AIAnalysisResult({ analysis, originalResumeText, jobDescription, onSave, isSaving }) {
  const dispatch = useDispatch()
  const { isGeneratingPDF, pdfError } = useSelector((s) => s.aiResume)
  const score = Math.max(0, Math.min(100, Number(analysis?.matchScore || 0)))
  const color = scoreColor(score)
  const [displayScore, setDisplayScore] = useState(0)
  const [versionName, setVersionName] = useState('')

  const circumference = useMemo(() => 2 * Math.PI * 48, [])
  const dashOffset = useMemo(() => circumference - (score / 100) * circumference, [circumference, score])

  useEffect(() => {
    let n = 0
    setDisplayScore(0)
    const target = Math.round(score)
    const id = setInterval(() => {
      n += Math.max(1, Math.ceil(target / 28))
      if (n >= target) {
        setDisplayScore(target)
        clearInterval(id)
      } else setDisplayScore(n)
    }, 18)
    return () => clearInterval(id)
  }, [score])

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Copied to clipboard!')
    } catch {
      toast.error('Copy failed')
    }
  }

  const suggestions = Array.isArray(analysis?.suggestions) ? analysis.suggestions : []

  const handleDownload = async () => {
    try {
      const blob = await dispatch(
        generatePDF({
          originalResumeText,
          jobDescription,
          suggestions,
        })
      ).unwrap()

      const fileName = `ATS_Resume_${Date.now()}.pdf`
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      window.URL.revokeObjectURL(url)
      toast.success('PDF ready to download')
    } catch (e) {
      toast.error(e?.message || 'PDF generation failed')
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Match score */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Brain size={15} className="text-brand-400" /> Match Score
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{color.label}</p>
          </div>
          <Sparkles size={16} className="text-brand-400" />
        </div>

        <div className="flex items-center gap-4">
          <div className={`relative w-28 h-28 rounded-full grid place-items-center ${color.bg} ring-1 ${color.ring}`}>
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="48" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
              <circle
                cx="60"
                cy="60"
                r="48"
                fill="none"
                stroke="currentColor"
                className={color.text}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="text-center">
              <p className={`text-3xl font-bold tabular-nums ${color.text}`}>{displayScore}</p>
              <p className="text-[11px] text-slate-500 -mt-0.5">/ 100</p>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-500">Interpretation</p>
            <p className="text-sm text-white mt-1">
              {score >= 71
                ? 'Your resume aligns strongly with this role. Fine-tune wording and add missing keywords.'
                : score >= 41
                  ? 'You match many requirements, but adding missing keywords and stronger bullets will improve ATS fit.'
                  : 'Low ATS fit. Consider tailoring skills and impact-driven bullets to match the job requirements.'}
            </p>
          </div>
        </div>
      </div>

      {/* Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SkillPills title="Matched Skills" items={analysis?.matchedSkills} tone="good" />
        <SkillPills title="Missing Skills" items={analysis?.missingSkills} tone="bad" />
      </div>

      {/* Summary */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold text-white mb-3">AI Summary</h3>
        <p className="text-sm text-slate-300 italic leading-relaxed">
          {analysis?.summary || 'No summary returned.'}
        </p>
      </div>

      {/* Suggestions */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white">Suggested Improvements</h3>
          <span className="text-xs text-slate-400 bg-white/5 px-2 py-1 rounded-full border border-white/10">
            {suggestions.length} items
          </span>
        </div>

        {suggestions.length ? (
          <div className="space-y-3">
            {suggestions.map((s, idx) => (
              <motion.div
                key={`${idx}-${s.rewritten?.slice(0, 16)}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1, duration: 0.35 }}
                className="rounded-xl p-4 border border-white/10 bg-white/[0.02]"
              >
                <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Original</p>
                <p className="text-sm text-slate-400">{s.original}</p>

                <div className="my-3 h-px bg-white/5" />

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mb-1">Improved</p>
                    <p className="text-sm text-white">{s.rewritten}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(s.rewritten)}
                    className="p-2 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors shrink-0"
                    aria-label="Copy improved bullet"
                    title="Copy"
                  >
                    <Copy size={15} />
                  </button>
                </div>

                {s.reason ? (
                  <p className="text-xs text-slate-500 italic mt-3">
                    <span className="text-slate-400 not-italic font-medium">Why:</span> {s.reason}
                  </p>
                ) : null}
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No suggestions returned.</p>
        )}
      </div>

      {/* ATS Resume PDF Generation Card */}
      <div className="glass-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <FileDown size={16} className="text-brand-400" /> Generate ATS-Optimized Resume
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              AI will rewrite your full resume applying all suggestions and missing keywords
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          disabled={isGeneratingPDF || !originalResumeText || !jobDescription}
          className={`mt-4 w-full btn-primary text-sm py-3 inline-flex items-center justify-center gap-2 ${
            isGeneratingPDF ? 'opacity-80 cursor-not-allowed' : ''
          }`}
        >
          {isGeneratingPDF ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Generating your ATS resume...
            </>
          ) : (
            <>
              <Sparkles size={15} /> <Download size={15} /> Generate & Download PDF
            </>
          )}
        </button>

        <p className="text-xs text-slate-500 mt-2">
          PDF will be ATS-safe (no tables, single column, plain text)
        </p>

        {pdfError ? (
          <div className="mt-3 rounded-xl p-3 border border-red-500/20 bg-red-500/10">
            <p className="text-xs text-red-300">{pdfError}</p>
          </div>
        ) : null}
      </div>

      {/* Save bar */}
      <div className="sticky bottom-3">
        <div className="glass-card p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-500 mb-1">Version name</p>
            <input
              value={versionName}
              onChange={(e) => setVersionName(e.target.value)}
              placeholder="Google SWE - May 2026"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-600 outline-none focus:border-brand-500/40"
            />
          </div>
          <button
            type="button"
            onClick={async () => {
              const n = versionName.trim()
              if (!n) return toast.error('Please enter a version name')
              await onSave(n)
              setVersionName('')
            }}
            disabled={isSaving}
            className="btn-primary text-sm py-2.5 px-4 inline-flex items-center justify-center gap-2"
          >
            {isSaving ? 'Saving…' : 'Save Analysis'}
          </button>
        </div>
      </div>
    </motion.div>
  )
}

